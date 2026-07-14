pub mod store;

use chrono::{DateTime, Utc};
use serde::{Deserialize, Serialize};
use uuid::Uuid;

use crate::db::QueryResult;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Conversation {
    pub id: Uuid,
    pub user_id: Uuid,
    pub title: String,
    pub active_database_ids: Vec<Uuid>,
    pub messages: Vec<Message>,
    pub created_at: DateTime<Utc>,
    pub updated_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct Message {
    pub id: Uuid,
    pub role: MessageRole,
    pub content: MessageContent,
    pub created_at: DateTime<Utc>,
}

#[derive(Debug, Clone, Copy, PartialEq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum MessageRole {
    User,
    Assistant,
    System,
    Tool,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
// #[serde(tag = "kind")]
// pub enum MessageContent {
//     Text(String),
//     SqlResult {
//         sql: String,
//         result: QueryResult,
//         explanation: String,
//     },
//     AgentTrace(Vec<crate::agent::AgentStep>),
//     Error(String),
// }
#[serde(tag = "kind", content = "data")]
pub enum MessageContent {
    Text(String),
    SqlResult {
        sql: String,
        result: QueryResult,
        explanation: String,
    },
    AgentTrace(Vec<crate::agent::AgentStep>),
    Error(String),
}
