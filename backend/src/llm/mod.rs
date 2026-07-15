pub mod anthropic;
pub mod helix;
pub mod llama_cpp;

use async_trait::async_trait;
use futures::stream::BoxStream;
use serde::{Deserialize, Serialize};

use crate::error::LlmError;

#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum Role {
    User,
    Assistant,
    System,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LlmMessage {
    pub role: Role,
    pub content: String,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ToolDefinition {
    pub name: String,
    pub description: String,
    pub parameters: serde_json::Value, // JSON Schema
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct ToolCallRequest {
    pub name: String,
    pub arguments: serde_json::Value,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct LlmResponse {
    pub text: String,
    pub tool_call: Option<ToolCallRequest>,
}

#[derive(Debug, Clone)]
pub enum StreamDelta {
    Reasoning(String),
    Token(String),
    Done,
}

#[async_trait]
pub trait LlmClient: Send + Sync {
    async fn chat_completion(
        &self,
        messages: Vec<LlmMessage>,
        tools: Option<Vec<ToolDefinition>>,
    ) -> Result<LlmResponse, LlmError>;
    async fn embed(&self, text: &str) -> Result<Vec<f32>, LlmError>;

    /// Unconstrained, token-streamed completion — used for the actual
    /// natural-language answer text (never for tool-call decisions, which
    /// stay grammar-constrained JSON via `chat_completion` since a JSON
    /// blob typing out token-by-token isn't useful UX).

    async fn stream_chat_completion(
        &self,
        messages: Vec<LlmMessage>,
    ) -> Result<BoxStream<'static, Result<StreamDelta, LlmError>>, LlmError>;
}
// #[async_trait]
// pub trait LlmClient: Send + Sync {
//     // async fn chat_completion(
//     //     &self,
//     //     messages: Vec<LlmMessage>,
//     //     tools: Option<Vec<ToolDefinition>>,
//     // ) -> Result<LlmResponse, LlmError>;
//     // async fn embed(&self, text: &str) -> Result<Vec<f32>, LlmError>;
// }
