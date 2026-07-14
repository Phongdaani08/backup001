pub mod orchestrator;
pub mod tools;

use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::{db::QueryResult, llm::LlmMessage, rag::RetrievedChunk};

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AgentState {
    pub id: Uuid,
    pub conversation_id: Uuid,
    pub user_query: String,
    pub status: AgentStatus,
    pub steps: Vec<AgentStep>,
    pub max_iterations: u32,
    pub history: Vec<LlmMessage>,
}

#[derive(Debug, Clone, PartialEq, Serialize, Deserialize)]
pub enum AgentStatus {
    Planning,
    Retrieving,
    GeneratingSql,
    ExecutingSql,
    Reflecting,
    Completed,
    Failed(String),
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct AgentStep {
    pub step_number: u32,
    pub kind: AgentStepKind,
    pub timestamp: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "kind")]
pub enum AgentStepKind {
    Thought { content: String },
    ToolCall { call: ToolCall },
    ToolResult { result: ToolResult },
    FinalAnswer { content: String },
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "tool")]
pub enum ToolCall {
    RetrieveSchema {
        query: String,
        database_id: Option<Uuid>,
        top_k: usize,
    },
    GenerateSql {
        natural_language: String,
        schema_context: String,
        database_id: Uuid,
    },
    ValidateSql {
        sql: String,
        database_id: Uuid,
    },
    ExecuteSql {
        database_id: Uuid,
        sql: String,
    },
}

// #[derive(Debug, Clone, Serialize, Deserialize)]
// #[serde(tag = "tool")]
// pub enum ToolResult {
//     SchemaChunks(Vec<RetrievedChunk>),
//     GeneratedSql(String),
//     ValidationResult { valid: bool, errors: Vec<String> },
//     QueryResult(QueryResult),
//     Error(String),
// }

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "event", rename_all = "snake_case")]
pub enum AgentEvent {
    /// A completed, discrete step: a tool call, its result, or a thought.
    /// Rendered as the collapsible "reasoning trace" in the UI.
    Step(AgentStep),
    /// One chunk of the final answer's text, as it streams from the model.
    /// Rendered as a live-typing chat bubble.
    Reasoning(String),
    Token(String),
    /// The final answer has finished streaming.
    ToolProgress {
        tool: String,
        message: String,
    },
    Done,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "tool")]
pub enum ToolResult {
    SchemaChunks { chunks: Vec<RetrievedChunk> },

    GeneratedSql { sql: String },

    ValidationResult { valid: bool, errors: Vec<String> },

    QueryResult { result: QueryResult },

    Error { message: String },
}
