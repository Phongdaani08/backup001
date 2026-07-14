use crate::error::LlmError;
use async_trait::async_trait;
use futures::stream::{self, BoxStream};
use serde_json::json;

use super::{
    LlmClient, LlmMessage, LlmResponse, Role, StreamDelta, ToolCallRequest, ToolDefinition,
};

const ANTHROPIC_API_URL: &str = "https://api.anthropic.com/v1/messages";
const ANTHROPIC_VERSION: &str = "2023-06-01";
const CHAT_MODEL: &str = "claude-sonnet-4-6";

// Anthropic doesn't expose an embeddings endpoint, so embeddings go through
// Voyage AI (Anthropic's recommended embeddings partner). Swap this out for
// whatever embedding provider you prefer — the LlmClient trait boundary
// keeps that choice out of the agent/rag code entirely.
const VOYAGE_API_URL: &str = "https://api.voyageai.com/v1/embeddings";
const EMBED_MODEL: &str = "voyage-3";

pub struct AnthropicClient {
    http: reqwest::Client,
    anthropic_key: String,
    voyage_key: String,
}

impl AnthropicClient {
    pub fn new(anthropic_key: String, voyage_key: String) -> Self {
        Self {
            http: reqwest::Client::new(),
            anthropic_key,
            voyage_key,
        }
    }
}

#[async_trait]
impl LlmClient for AnthropicClient {
    async fn chat_completion(
        &self,
        messages: Vec<LlmMessage>,
        tools: Option<Vec<ToolDefinition>>,
    ) -> Result<LlmResponse, LlmError> {
        let (system, turns): (Option<String>, Vec<_>) = {
            let mut system = None;
            let mut turns = Vec::new();
            for m in messages {
                match m.role {
                    Role::System => system = Some(m.content),
                    Role::User => turns.push(json!({ "role": "user", "content": m.content })),
                    Role::Assistant => {
                        turns.push(json!({ "role": "assistant", "content": m.content }))
                    }
                }
            }
            (system, turns)
        };

        let anthropic_tools: Option<Vec<serde_json::Value>> = tools.map(|ts| {
            ts.into_iter()
                .map(|t| json!({ "name": t.name, "description": t.description, "input_schema": t.parameters }))
                .collect()
        });

        let mut body = json!({
            "model": CHAT_MODEL,
            "max_tokens": 2048,
            "messages": turns,
        });
        if let Some(system) = system {
            body["system"] = json!(system);
        }
        if let Some(tools) = anthropic_tools {
            body["tools"] = json!(tools);
        }

        let resp = self
            .http
            .post(ANTHROPIC_API_URL)
            .header("x-api-key", &self.anthropic_key)
            .header("anthropic-version", ANTHROPIC_VERSION)
            .json(&body)
            .send()
            .await?;

        if !resp.status().is_success() {
            let status = resp.status();
            let text = resp.text().await.unwrap_or_default();
            return Err(LlmError::Api(format!(
                "anthropic returned {status}: {text}"
            )));
        }

        let data: serde_json::Value = resp.json().await?;
        let content = data
            .get("content")
            .and_then(|c| c.as_array())
            .ok_or_else(|| LlmError::Parse("missing content array".into()))?;

        let mut text = String::new();
        let mut tool_call = None;
        for block in content {
            match block.get("type").and_then(|t| t.as_str()) {
                Some("text") => {
                    if let Some(t) = block.get("text").and_then(|t| t.as_str()) {
                        text.push_str(t);
                    }
                }
                Some("tool_use") => {
                    tool_call = Some(ToolCallRequest {
                        name: block
                            .get("name")
                            .and_then(|n| n.as_str())
                            .unwrap_or_default()
                            .to_string(),
                        arguments: block.get("input").cloned().unwrap_or(json!({})),
                    });
                }
                _ => {}
            }
        }

        Ok(LlmResponse { text, tool_call })
    }

    async fn embed(&self, text: &str) -> Result<Vec<f32>, LlmError> {
        let resp = self
            .http
            .post(VOYAGE_API_URL)
            .bearer_auth(&self.voyage_key)
            .json(&json!({ "input": [text], "model": EMBED_MODEL }))
            .send()
            .await?;

        if !resp.status().is_success() {
            let status = resp.status();
            let text = resp.text().await.unwrap_or_default();
            return Err(LlmError::Api(format!("voyage returned {status}: {text}")));
        }

        let data: serde_json::Value = resp.json().await?;
        let embedding = data
            .get("data")
            .and_then(|d| d.get(0))
            .and_then(|d| d.get("embedding"))
            .and_then(|e| e.as_array())
            .ok_or_else(|| LlmError::Parse("missing embedding in response".into()))?
            .iter()
            .filter_map(|v| v.as_f64().map(|f| f as f32))
            .collect();

        Ok(embedding)
    }

    async fn stream_chat_completion(
        &self,
        messages: Vec<LlmMessage>,
    ) -> Result<BoxStream<'static, Result<StreamDelta, LlmError>>, LlmError> {
        let response = self.chat_completion(messages, None).await?;
        let items = vec![Ok(StreamDelta::Token(response.text)), Ok(StreamDelta::Done)];
        Ok(Box::pin(stream::iter(items)))
    }
}
