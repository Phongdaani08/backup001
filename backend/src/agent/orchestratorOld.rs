use std::sync::Arc;

use chrono::Utc;
use tokio::sync::mpsc::Sender;

use crate::{
    db::{contains_write_operation, registry::DatabaseRegistry},
    error::AppError,
    llm::{LlmClient, LlmMessage, Role},
    rag::{vector_store::VectorStore, VectorFilter},
};

use super::{
    tools::{parse_tool_call, tool_definitions, ParsedCall},
    AgentState, AgentStatus, AgentStep, AgentStepKind, ToolCall, ToolResult,
};

enum StepOutcome {
    Continue,
    ReadyToAnswer,
}
const SYSTEM_PROMPT: &str = r#"You are a Text2SQL agent. You answer questions about data by:
1. Retrieving relevant schema context and past query examples (retrieve_schema)
2. Generating a SQL query grounded in that context (generate_sql)
3. Validating it (validate_sql)
4. Executing it (execute_sql)
5. Calling final_answer with a natural-language answer, referencing the actual returned data.

If execute_sql returns an error, read it, fix the SQL (regenerate or adjust), and try again rather than giving up.
Never call final_answer without having executed a query first, unless the question cannot be answered from the available databases.
Only ever produce read-only SELECT statements."#;

pub struct AgentOrchestrator {
    pub llm: Arc<dyn LlmClient>,
    pub vector_store: Arc<dyn VectorStore>,
    pub db_registry: Arc<DatabaseRegistry>,
}

impl AgentOrchestrator {
    pub async fn run(&self, state: &mut AgentState) -> Result<(), AppError> {
        while state.steps.len() < state.max_iterations as usize {
            match state.status {
                AgentStatus::Completed | AgentStatus::Failed(_) => break,
                _ => self.step(state).await?,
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

    /// Same loop as `run`, but pushes each step down `tx` as it's produced so
    /// a caller (the SSE handler) can stream the agent's reasoning live.
    pub async fn run_streaming(
        &self,
        state: &mut AgentState,
        tx: Sender<AgentStep>,
    ) -> Result<(), AppError> {
        while state.steps.len() < state.max_iterations as usize {
            match state.status {
                AgentStatus::Completed | AgentStatus::Failed(_) => break,
                _ => {
                    self.step(state).await?;
                    if let Some(latest) = state.steps.last() {
                        let _ = tx.send(latest.clone()).await;
                    }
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

    fn push_assistant_message(messages: &mut Vec<LlmMessage>, content: String) {
        if let Some(last) = messages.last_mut() {
            if matches!(last.role, Role::Assistant) {
                last.content.push('\n');
                last.content.push_str(&content);
                return;
            }
        }

        messages.push(LlmMessage {
            role: Role::Assistant,
            content,
        });
    }
    async fn step(&self, state: &mut AgentState) -> Result<(), AppError> {
        let step_number = state.steps.len() as u32 + 1;
        let messages = self.render_messages(state);

        let response = self
            .llm
            .chat_completion(messages, Some(tool_definitions()))
            .await?;

        let Some(call) = response.tool_call else {
            // Model responded with plain text instead of a tool call — log it
            // as a thought and let the next iteration try again.
            state.steps.push(AgentStep {
                step_number,
                kind: AgentStepKind::Thought {
                    content: response.text,
                },
                timestamp: Utc::now(),
            });
            return Ok(());
        };

        match parse_tool_call(&call.name, call.arguments)? {
            ParsedCall::Final(content) => {
                state.steps.push(AgentStep {
                    step_number,
                    kind: AgentStepKind::FinalAnswer { content },
                    timestamp: Utc::now(),
                });
                state.status = AgentStatus::Completed;
            }
            ParsedCall::Tool(tool_call) => {
                state.status = status_for(&tool_call);
                state.steps.push(AgentStep {
                    step_number,
                    kind: AgentStepKind::ToolCall {
                        call: tool_call.clone(),
                    },
                    timestamp: Utc::now(),
                });

                let result = self.execute_tool(tool_call).await;

                state.steps.push(AgentStep {
                    step_number,
                    kind: AgentStepKind::ToolResult { result },
                    timestamp: Utc::now(),
                });
            }
        }

        Ok(())
    }

    async fn execute_tool(&self, call: ToolCall) -> ToolResult {
        match call {
            ToolCall::RetrieveSchema {
                query,
                database_id,
                top_k,
            } => {
                let embedding = match self.llm.embed(&query).await {
                    Ok(e) => e,
                    // Err(e) => return ToolResult::Error(e.to_string()),
                    Err(e) => {
                        return ToolResult::Error {
                            message: e.to_string(),
                        }
                    }
                };
                let filter = database_id.map(|id| VectorFilter {
                    database_ids: Some(vec![id]),
                });
                match self.vector_store.search(embedding, top_k, filter).await {
                    // Ok(chunks) => ToolResult::SchemaChunks(chunks),
                    Ok(chunks) => ToolResult::SchemaChunks { chunks },
                    // Err(e) => ToolResult::Error(e.to_string()),
                    Err(e) => {
                        return ToolResult::Error {
                            message: e.to_string(),
                        }
                    }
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

    /// Flattens conversation + step history into messages the LLM sees.
    /// Including prior tool results (including errors) is what lets the
    /// model self-correct instead of repeating the same mistake.
    fn render_messages(&self, state: &AgentState) -> Vec<LlmMessage> {
        let mut messages = vec![
            LlmMessage {
                role: Role::System,
                content: SYSTEM_PROMPT.to_string(),
            },
            LlmMessage {
                role: Role::User,
                content: state.user_query.clone(),
            },
        ];

        for step in &state.steps {
            match &step.kind {
                // AgentStepKind::Thought { content } => {
                //     messages.push(LlmMessage {
                //         role: Role::Assistant,
                //         content: content.clone(),
                //     });
                // }
                // AgentStepKind::ToolCall { call } => {
                //     messages.push(LlmMessage {
                //         role: Role::Assistant,
                //         content: format!(
                //             "[calling tool] {}",
                //             serde_json::to_string(call).unwrap_or_default()
                //         ),
                //     });
                // }
                AgentStepKind::Thought { content } => {
                    Self::push_assistant_message(&mut messages, content.clone());
                }

                AgentStepKind::ToolCall { call } => {
                    Self::push_assistant_message(
                        &mut messages,
                        format!(
                            "[calling tool] {}",
                            serde_json::to_string(call).unwrap_or_default()
                        ),
                    );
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
