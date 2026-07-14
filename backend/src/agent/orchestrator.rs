use std::sync::Arc;

use chrono::Utc;
use futures::StreamExt;
use tokio::sync::mpsc::Sender;

use crate::{
    db::{contains_write_operation, registry::DatabaseRegistry},
    error::AppError,
    llm::{LlmClient, LlmMessage, Role, StreamDelta},
    rag::{vector_store::VectorStore, VectorFilter},
};

use super::{
    tools::{parse_tool_call, tool_definitions, ParsedCall},
    AgentEvent, AgentState, AgentStatus, AgentStep, AgentStepKind, ToolCall, ToolResult,
};

const SYSTEM_PROMPT: &str = r#"You are a Text2SQL agent. You answer questions about data by:
1. Retrieving relevant schema context and past query examples (retrieve_schema)
2. Generating a SQL query grounded in that context (generate_sql)
3. Validating it (validate_sql)
4. Executing it (execute_sql)
5. Calling final_answer once you have enough information to respond.

If execute_sql returns an error, read it, fix the SQL (regenerate or adjust), and try again rather than giving up.
Never call final_answer without having executed a query first, unless the question cannot be answered from the
available databases, or is plain conversation that needs no data (e.g. a greeting) — in that case call
final_answer right away.
Only ever produce read-only SELECT statements."#;

/// Outcome of a single decision step: either the agent picked a tool and we
/// should keep looping, or it decided it's ready to answer, in which case
/// the caller switches to streaming the actual answer text.
enum StepOutcome {
    Continue,
    ReadyToAnswer,
}

pub struct AgentOrchestrator {
    pub llm: Arc<dyn LlmClient>,
    pub vector_store: Arc<dyn VectorStore>,
    pub db_registry: Arc<DatabaseRegistry>,
}

impl AgentOrchestrator {
    pub async fn run(&self, state: &mut AgentState) -> Result<(), AppError> {
        self.drive(state, None).await
    }

    /// Same loop as `run`, but pushes an `AgentEvent` down `tx` for every
    /// discrete step AND for every token of the streamed final answer, so a
    /// caller (the SSE handler) can render both the reasoning trace and a
    /// live-typing answer bubble off one channel.
    pub async fn run_streaming(
        &self,
        state: &mut AgentState,
        tx: Sender<AgentEvent>,
    ) -> Result<(), AppError> {
        self.drive(state, Some(&tx)).await
    }

    async fn drive(
        &self,
        state: &mut AgentState,
        tx: Option<&Sender<AgentEvent>>,
    ) -> Result<(), AppError> {
        while state.steps.len() < state.max_iterations as usize {
            if matches!(
                state.status,
                AgentStatus::Completed | AgentStatus::Failed(_)
            ) {
                break;
            }
            match self.step(state, tx).await? {
                StepOutcome::Continue => continue,
                StepOutcome::ReadyToAnswer => {
                    self.stream_final_answer(state, tx).await?;
                    break;
                }
            }
        }
        if !matches!(
            state.status,
            AgentStatus::Completed | AgentStatus::Failed(_)
        ) {
            state.status =
                AgentStatus::Failed("max iterations reached without a final answer".into());
        }
        Ok(())
    }

    /// One tool-selection decision. Always a fast, grammar-constrained JSON
    /// call — never streamed, since a JSON blob typing out token-by-token
    /// isn't useful to show anyone.
    async fn step(
        &self,
        state: &mut AgentState,
        tx: Option<&Sender<AgentEvent>>,
    ) -> Result<StepOutcome, AppError> {
        let step_number = state.steps.len() as u32 + 1;
        let messages = self.render_messages(state);

        let response = self
            .llm
            .chat_completion(messages, Some(tool_definitions()))
            .await?;

        let Some(call) = response.tool_call else {
            let step = AgentStep {
                step_number,
                kind: AgentStepKind::Thought {
                    content: response.text,
                },
                timestamp: Utc::now(),
            };
            self.emit(state, tx, step).await;
            return Ok(StepOutcome::Continue);
        };

        match parse_tool_call(&call.name, call.arguments)? {
            // We deliberately ignore any `content` the model put in the
            // final_answer arguments — it was generated under JSON grammar
            // constraints, not meant to be shown. The real visible answer
            // comes from stream_final_answer's unconstrained call.
            ParsedCall::Final(_) => Ok(StepOutcome::ReadyToAnswer),
            ParsedCall::Tool(tool_call) => {
                state.status = status_for(&tool_call);
                let call_step = AgentStep {
                    step_number,
                    kind: AgentStepKind::ToolCall {
                        call: tool_call.clone(),
                    },
                    timestamp: Utc::now(),
                };
                self.emit(state, tx, call_step).await;

                //              let result = self.execute_tool(tool_call).await;
                let result = self.execute_tool(tool_call, tx).await;
                let result_step = AgentStep {
                    step_number,
                    kind: AgentStepKind::ToolResult { result },
                    timestamp: Utc::now(),
                };
                self.emit(state, tx, result_step).await;

                Ok(StepOutcome::Continue)
            }
        }
    }

    /// Generates the actual natural-language answer as an unconstrained,
    /// token-streamed completion, forwarding each token live if `tx` is set.
    async fn stream_final_answer(
        &self,
        state: &mut AgentState,
        tx: Option<&Sender<AgentEvent>>,
    ) -> Result<(), AppError> {
        let mut messages = self.render_messages(state);
        messages.push(LlmMessage {
            role: Role::User,
            content:
                "Now answer in plain natural language, referencing the actual data returned above. \
                      No JSON, no tool calls — just the answer."
                    .to_string(),
        });

        let mut stream = self.llm.stream_chat_completion(messages).await?;
        let mut full_text = String::new();
        let mut reasoning_text = String::new();

        while let Some(delta) = stream.next().await {
            match delta? {
                StreamDelta::Reasoning(reasoning) => {
                    reasoning_text.push_str(&reasoning);

                    if let Some(tx) = tx {
                        let _ = tx.send(AgentEvent::Reasoning(reasoning)).await;
                    }
                }
                StreamDelta::Token(token) => {
                    full_text.push_str(&token);
                    if let Some(tx) = tx {
                        let _ = tx.send(AgentEvent::Token(token)).await;
                    }
                }
                StreamDelta::Done => break,
            }
        }

        let step_number = state.steps.len() as u32 + 1;
        let step = AgentStep {
            step_number,
            kind: AgentStepKind::FinalAnswer { content: full_text },
            timestamp: Utc::now(),
        };
        state.steps.push(step.clone());
        if let Some(tx) = tx {
            let _ = tx.send(AgentEvent::Step(step)).await;
            let _ = tx.send(AgentEvent::Done).await;
        }
        state.status = AgentStatus::Completed;
        Ok(())
    }

    /// Records a step on state and, if a channel is attached, forwards it live.
    async fn emit(&self, state: &mut AgentState, tx: Option<&Sender<AgentEvent>>, step: AgentStep) {
        if let Some(tx) = tx {
            let _ = tx.send(AgentEvent::Step(step.clone())).await;
        }
        state.steps.push(step);
    }

    async fn execute_tool(&self, call: ToolCall, tx: Option<&Sender<AgentEvent>>) -> ToolResult {
        match call {
            // ToolCall::RetrieveSchema {
            //     query,
            //     database_id,
            //     top_k,
            // } => {
            //     let embedding = match self.llm.embed(&query).await {
            //         Ok(e) => e,
            //         // Err(e) => return ToolResult::Error(e.to_string()),
            //         Err(e) => {
            //             return ToolResult::Error {
            //                 message: e.to_string(),
            //             }
            //         }
            //     };
            //     let filter = database_id.map(|id| VectorFilter {
            //         database_ids: Some(vec![id]),
            //     });
            //     match self.vector_store.search(embedding, top_k, filter).await {
            //         // Ok(chunks) => ToolResult::SchemaChunks(chunks),
            //         Ok(chunks) => ToolResult::SchemaChunks { chunks },
            //         // Err(e) => ToolResult::Error(e.to_string()),
            //         Err(e) => {
            //             return ToolResult::Error {
            //                 message: e.to_string(),
            //             }
            //         }
            //     }
            // }
            //
            ToolCall::RetrieveSchema {
                query,
                database_id,
                top_k,
            } => {
                if let Some(tx) = &tx {
                    let _ = tx
                        .send(AgentEvent::ToolProgress {
                            tool: "retrieve_schema".to_string(),
                            message: "Creating embedding".to_string(),
                        })
                        .await;
                }

                let embedding = match self.llm.embed(&query).await {
                    Ok(e) => e,
                    Err(e) => {
                        return ToolResult::Error {
                            message: e.to_string(),
                        };
                    }
                };

                if let Some(tx) = &tx {
                    let _ = tx
                        .send(AgentEvent::ToolProgress {
                            tool: "retrieve_schema".to_string(),
                            message: "Searching vector store".to_string(),
                        })
                        .await;
                }

                let filter = database_id.map(|id| VectorFilter {
                    database_ids: Some(vec![id]),
                });

                match self.vector_store.search(embedding, top_k, filter).await {
                    Ok(chunks) => {
                        if let Some(tx) = &tx {
                            let _ = tx
                                .send(AgentEvent::ToolProgress {
                                    tool: "retrieve_schema".to_string(),
                                    message: format!("Found {} chunks", chunks.len()),
                                })
                                .await;
                        }

                        ToolResult::SchemaChunks { chunks }
                    }

                    Err(e) => ToolResult::Error {
                        message: e.to_string(),
                    },
                }
            }

            ToolCall::GenerateSql {
                natural_language,
                schema_context,
                ..
            } => {
                let prompt = format!(
                    "Schema context:\n{schema_context}\n\nWrite a single read-only SQL query for: {natural_language}\n\
                     Return only the SQL statement, no commentary, no code fences."
                );
                match self
                    .llm
                    .chat_completion(
                        vec![LlmMessage {
                            role: Role::User,
                            content: prompt,
                        }],
                        None,
                    )
                    .await
                {
                    // Ok(resp) => ToolResult::GeneratedSql(strip_code_fences(&resp.text)),
                    Ok(resp) => ToolResult::GeneratedSql {
                        sql: strip_code_fences(&resp.text),
                    },
                    // Err(e) => ToolResult::Error(e.to_string()),
                    Err(e) => ToolResult::Error {
                        message: e.to_string(),
                    },
                }
            }

            ToolCall::ValidateSql { sql, .. } => {
                if contains_write_operation(&sql) {
                    ToolResult::ValidationResult {
                        valid: false,
                        errors: vec!["Only SELECT queries are permitted.".into()],
                    }
                } else if sql.trim().is_empty() {
                    ToolResult::ValidationResult {
                        valid: false,
                        errors: vec!["Empty query.".into()],
                    }
                } else {
                    ToolResult::ValidationResult {
                        valid: true,
                        errors: vec![],
                    }
                }
            }

            ToolCall::ExecuteSql { database_id, sql } => {
                let Some(executor) = self.db_registry.get(&database_id).await else {
                    // return ToolResult::Error(format!("unknown database_id: {database_id}"));
                    return ToolResult::Error {
                        message: format!("unknown database_id: {database_id}"),
                    };
                };
                match executor.execute_query(&sql).await {
                    // Ok(result) => ToolResult::QueryResult(result),
                    Ok(result) => ToolResult::QueryResult { result },
                    // Err(e) => ToolResult::Error(e.to_string()),
                    Err(e) => {
                        return ToolResult::Error {
                            message: e.to_string(),
                        }
                    }
                }
            }
        }
    }

    // async fn execute_tool(&self, call: ToolCall) -> ToolResult {
    //     match call {
    //         ToolCall::RetrieveSchema { query, database_id, top_k } => {
    //             let embedding = match self.llm.embed(&query).await {
    //                 Ok(e) => e,
    //                 Err(e) => return ToolResult::Error(e.to_string()),
    //             };
    //             let filter = database_id.map(|id| VectorFilter { database_ids: Some(vec![id]) });
    //             match self.vector_store.search(embedding, top_k, filter).await {
    //                 Ok(chunks) => ToolResult::SchemaChunks(chunks),
    //                 Err(e) => ToolResult::Error(e.to_string()),
    //             }
    //         }
    //
    //         ToolCall::GenerateSql { natural_language, schema_context, .. } => {
    //             let prompt = format!(
    //                 "Schema context:\n{schema_context}\n\nWrite a single read-only SQL query for: {natural_language}\n\
    //                  Return only the SQL statement, no commentary, no code fences."
    //             );
    //             match self
    //                 .llm
    //                 .chat_completion(vec![LlmMessage { role: Role::User, content: prompt }], None)
    //                 .await
    //             {
    //                 Ok(resp) => ToolResult::GeneratedSql(strip_code_fences(&resp.text)),
    //                 Err(e) => ToolResult::Error(e.to_string()),
    //             }
    //         }
    //
    //         ToolCall::ValidateSql { sql, .. } => {
    //             if contains_write_operation(&sql) {
    //                 ToolResult::ValidationResult { valid: false, errors: vec!["Only SELECT queries are permitted.".into()] }
    //             } else if sql.trim().is_empty() {
    //                 ToolResult::ValidationResult { valid: false, errors: vec!["Empty query.".into()] }
    //             } else {
    //                 ToolResult::ValidationResult { valid: true, errors: vec![] }
    //             }
    //         }
    //
    //         ToolCall::ExecuteSql { database_id, sql } => {
    //             let Some(executor) = self.db_registry.get(&database_id).await else {
    //                 return ToolResult::Error(format!("unknown database_id: {database_id}"));
    //             };
    //             match executor.execute_query(&sql).await {
    //                 Ok(result) => ToolResult::QueryResult(result),
    //                 Err(e) => ToolResult::Error(e.to_string()),
    //             }
    //         }
    //     }
    // }

    /// Flattens conversation + step history into messages the LLM sees.
    /// Including prior tool results (including errors) is what lets the
    /// model self-correct instead of repeating the same mistake.
    fn render_messages(&self, state: &AgentState) -> Vec<LlmMessage> {
        // let mut messages = vec![
        //     LlmMessage {
        //         role: Role::System,
        //         content: SYSTEM_PROMPT.to_string(),
        //     },
        //     LlmMessage {
        //         role: Role::User,
        //         content: state.user_query.clone(),
        //     },
        // ];

        let mut messages = vec![LlmMessage {
            role: Role::System,
            content: SYSTEM_PROMPT.to_string(),
        }];
        messages.extend(state.history.iter().cloned());
        messages.push(LlmMessage {
            role: Role::User,
            content: state.user_query.clone(),
        });

        for step in &state.steps {
            match &step.kind {
                AgentStepKind::Thought { content } => {
                    messages.push(LlmMessage {
                        role: Role::Assistant,
                        content: content.clone(),
                    });
                }
                AgentStepKind::ToolCall { call } => {
                    messages.push(LlmMessage {
                        role: Role::Assistant,
                        content: format!(
                            "[calling tool] {}",
                            serde_json::to_string(call).unwrap_or_default()
                        ),
                    });
                }
                AgentStepKind::ToolResult { result } => {
                    messages.push(LlmMessage {
                        role: Role::User,
                        content: format!(
                            "[tool result] {}",
                            serde_json::to_string(result).unwrap_or_default()
                        ),
                    });
                }
                AgentStepKind::FinalAnswer { content } => {
                    messages.push(LlmMessage {
                        role: Role::Assistant,
                        content: content.clone(),
                    });
                }
            }
        }

        messages
    }
}

fn status_for(call: &ToolCall) -> AgentStatus {
    match call {
        ToolCall::RetrieveSchema { .. } => AgentStatus::Retrieving,
        ToolCall::GenerateSql { .. } => AgentStatus::GeneratingSql,
        ToolCall::ValidateSql { .. } => AgentStatus::Reflecting,
        ToolCall::ExecuteSql { .. } => AgentStatus::ExecutingSql,
    }
}

fn strip_code_fences(text: &str) -> String {
    text.trim()
        .trim_start_matches("```sql")
        .trim_start_matches("```")
        .trim_end_matches("```")
        .trim()
        .to_string()
}
