use crate::error::LlmError;
use async_trait::async_trait;
use futures::{stream::BoxStream, StreamExt};
use serde_json::json;

use super::llama_cpp::extract_embedding;
use super::{
    LlmClient, LlmMessage, LlmResponse, Role, StreamDelta, ToolCallRequest, ToolDefinition,
};

/// Client for the Helix gateway (helix.iam-z.site) — an OpenAI-compatible
/// chat/completions endpoint backed by Bedrock (Claude, Nova, DeepSeek,
/// Mistral, Qwen, ...). Unlike llama.cpp, Helix understands the native
/// OpenAI `tools` param, so tool calls don't need the grammar-constrained
/// JSON workaround. Helix has no `/v1/embeddings` route, so embeddings still
/// go through a local llama.cpp embedding server — the same chat/embedding
/// split AnthropicClient does with Voyage.
pub struct HelixClient {
    http: reqwest::Client,
    api_key: String,
    base_url: String,
    chat_model: String,
    embedding_base_url: String,
}

impl HelixClient {
    pub fn new(
        api_key: String,
        base_url: String,
        chat_model: String,
        embedding_base_url: String,
    ) -> Self {
        Self {
            http: reqwest::Client::new(),
            api_key,
            base_url,
            chat_model,
            embedding_base_url,
        }
    }

    fn render_oai_messages(messages: &[LlmMessage]) -> Vec<serde_json::Value> {
        messages
            .iter()
            .map(|m| {
                let role = match m.role {
                    Role::System => "system",
                    Role::User => "user",
                    Role::Assistant => "assistant",
                };
                json!({ "role": role, "content": m.content })
            })
            .collect()
    }
}

#[async_trait]
impl LlmClient for HelixClient {
    async fn chat_completion(
        &self,
        messages: Vec<LlmMessage>,
        tools: Option<Vec<ToolDefinition>>,
    ) -> Result<LlmResponse, LlmError> {
        let oai_tools: Option<Vec<serde_json::Value>> = tools.map(|ts| {
            ts.into_iter()
                .map(|t| {
                    json!({
                        "type": "function",
                        "function": {
                            "name": t.name,
                            "description": t.description,
                            "parameters": t.parameters,
                        }
                    })
                })
                .collect()
        });

        let mut body = json!({
            "model": self.chat_model,
            "messages": Self::render_oai_messages(&messages),
            "max_tokens": 1024,
            "temperature": 0.2,
        });
        if let Some(tools) = oai_tools {
            body["tools"] = json!(tools);
        }

        let resp = self
            .http
            .post(format!("{}/v1/chat/completions", self.base_url))
            .bearer_auth(&self.api_key)
            .json(&body)
            .send()
            .await?;

        if !resp.status().is_success() {
            let status = resp.status();
            let text = resp.text().await.unwrap_or_default();
            return Err(LlmError::Api(format!("helix returned {status}: {text}")));
        }

        let data: serde_json::Value = resp.json().await?;
        let message = data
            .get("choices")
            .and_then(|c| c.get(0))
            .and_then(|c| c.get("message"))
            .ok_or_else(|| LlmError::Parse("missing choices[0].message".into()))?;

        let tool_call = message
            .get("tool_calls")
            .and_then(|tc| tc.as_array())
            .and_then(|arr| arr.first())
            .and_then(|call| call.get("function"))
            .and_then(|f| {
                let name = f.get("name")?.as_str()?.to_string();
                let args_str = f.get("arguments")?.as_str().unwrap_or("{}");
                let arguments = serde_json::from_str(args_str).unwrap_or(json!({}));
                Some(ToolCallRequest { name, arguments })
            });

        let text = message
            .get("content")
            .and_then(|c| c.as_str())
            .unwrap_or_default()
            .to_string();

        Ok(LlmResponse { text, tool_call })
    }

    async fn embed(&self, text: &str) -> Result<Vec<f32>, LlmError> {
        let resp = self
            .http
            .post(format!("{}/v1/embeddings", self.embedding_base_url))
            .json(&json!({ "input": text }))
            .send()
            .await?;

        if !resp.status().is_success() {
            let status = resp.status();
            let text = resp.text().await.unwrap_or_default();
            return Err(LlmError::Api(format!(
                "embedding server returned {status}: {text}"
            )));
        }

        let data: serde_json::Value = resp.json().await?;
        extract_embedding(&data)
            .ok_or_else(|| LlmError::Parse("could not find embedding array in response".into()))
    }

    async fn stream_chat_completion(
        &self,
        messages: Vec<LlmMessage>,
    ) -> Result<BoxStream<'static, Result<StreamDelta, LlmError>>, LlmError> {
        let body = json!({
            "model": self.chat_model,
            "messages": Self::render_oai_messages(&messages),
            "max_tokens": 4024,
            "temperature": 0.4,
            "stream": true,
        });

        let resp = self
            .http
            .post(format!("{}/v1/chat/completions", self.base_url))
            .bearer_auth(&self.api_key)
            .json(&body)
            .send()
            .await?;

        if !resp.status().is_success() {
            let status = resp.status();
            let text = resp.text().await.unwrap_or_default();
            return Err(LlmError::Api(format!("helix returned {status}: {text}")));
        }

        let byte_stream = resp.bytes_stream();

        // Same OpenAI-style SSE framing as llama.cpp's streaming endpoint:
        //   data: {"choices":[{"delta":{"content":"..."}}]}
        //   data: [DONE]
        let stream = async_stream::stream! {
            futures::pin_mut!(byte_stream);
            let mut buf = String::new();

            while let Some(chunk) = byte_stream.next().await {
                let chunk = match chunk {
                    Ok(c) => c,
                    Err(e) => {
                        yield Err(LlmError::Request(e));
                        return;
                    }
                };
                buf.push_str(&String::from_utf8_lossy(&chunk));

                while let Some(pos) = buf.find('\n') {
                    let line = buf[..pos].trim().to_string();
                    buf.drain(..=pos);

                    let Some(payload) = line.strip_prefix("data:") else { continue };
                    let payload = payload.trim();
                    if payload.is_empty() {
                        continue;
                    }

                    if payload == "[DONE]" {
                        yield Ok(StreamDelta::Done);
                        return;
                    }

                    match serde_json::from_str::<serde_json::Value>(payload) {
                        Ok(json) => {
                            if let Some(content) = json
                                .get("choices")
                                .and_then(|c| c.get(0))
                                .and_then(|c| c.get("delta"))
                                .and_then(|d| d.get("content"))
                                .and_then(|c| c.as_str())
                            {
                                if !content.is_empty() {
                                    yield Ok(StreamDelta::Token(content.to_string()));
                                }
                            }
                        }
                        Err(e) => {
                            yield Err(LlmError::Parse(format!("bad SSE chunk from helix: {e}")));
                            return;
                        }
                    }
                }
            }
            yield Ok(StreamDelta::Done);
        };

        Ok(Box::pin(stream))
    }
}
