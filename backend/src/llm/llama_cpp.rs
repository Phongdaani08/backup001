use crate::error::LlmError;
use async_trait::async_trait;
use futures::{stream::BoxStream, StreamExt};
use serde_json::json;

use super::{
    LlmClient, LlmMessage, LlmResponse, Role, StreamDelta, ToolCallRequest, ToolDefinition,
};

// Generic "any valid JSON object" GBNF grammar. We don't compile a grammar
// per tool schema (that's a lot of machinery for marginal gain); instead we
// force the model to emit *some* valid JSON object via grammar, and enforce
// the tool schema ourselves in agent::tools::parse_tool_call. This is the
// standard pattern for structured output on llama.cpp server, see
// https://github.com/ggerganov/llama.cpp/blob/master/grammars/json.gbnf
const JSON_OBJECT_GRAMMAR: &str = r#"
root   ::= object
value  ::= object | array | string | number | ("true" | "false" | "null")
object ::= "{" ws ( member ("," ws member)* )? ws "}"
member ::= string ws ":" ws value
array  ::= "[" ws ( value ("," ws value)* )? ws "]"
string ::= "\"" ( [^"\\] | "\\" . )* "\""
number ::= "-"? ("0" | [1-9] [0-9]*) ("." [0-9]+)? ([eE] [+-]? [0-9]+)?
ws     ::= [ \t\n]*
"#;

pub struct LlamaCppClient {
    http: reqwest::Client,
    /// e.g. http://localhost:8080 — a llama-server running the chat/instruct model.
    chat_base_url: String,
    /// e.g. http://localhost:8081 — a separate llama-server running an
    /// embedding model (started with `--embedding`). Chat and embedding
    /// models are essentially never the same weights, so this is
    /// deliberately a second endpoint rather than reusing chat_base_url.
    embedding_base_url: String,
}

impl LlamaCppClient {
    pub fn new(chat_base_url: String, embedding_base_url: String) -> Self {
        Self {
            http: reqwest::Client::new(),
            chat_base_url,
            embedding_base_url,
        }
    }

    fn render_tool_instructions(tools: &[ToolDefinition]) -> String {
        let mut out = String::from(
            r#"
                You are a tool-calling agent.

                You MUST output ONLY valid JSON.

                The JSON format is ALWAYS:

                {
                "tool": "exact_tool_name",
                "arguments": {
                    "parameter": "value"
                }
                }

                Rules:
                - The "tool" value must exactly match one of the tool names below.
                - Use lowercase snake_case tool names.
                - Never use PascalCase.
                - Never put arguments outside the "arguments" object.
                - Never add explanations.
                - Never use markdown fences.

                Correct example:

                {
                "tool": "retrieve_schema",
                "arguments": {
                    "query": "find tables",
                    "top_k": 5
                }
                }

                Available tools:

                "#,
        );

        for t in tools {
            out.push_str(&format!(
                "\nTool name: {}\nDescription: {}\nArguments:\n{}\n",
                t.name,
                t.description,
                serde_json::to_string_pretty(&t.parameters).unwrap_or_default()
            ));
        }

        out.push_str(
            r#"
                Remember:
                Output ONLY the JSON object.
                "#,
        );

        out

        // let mut out = String::from(
        //     "You must respond with exactly one JSON object of the shape:\n\
        //      {\"tool\": \"<tool_name>\", \"arguments\": { ... }}\n\n\
        //      Available tools:\n",
        // );
        // for t in tools {
        //     out.push_str(&format!(
        //         "- {}: {}\n  arguments schema: {}\n",
        //         t.name,
        //         t.description,
        //         serde_json::to_string(&t.parameters).unwrap_or_default()
        //     ));
        // }
        // out.push_str("\nRespond with ONLY the JSON object. No commentary, no markdown fences.");
        // out
    }

    fn render_oai_messages(messages: &[LlmMessage]) -> Vec<serde_json::Value> {
        let mut out = Vec::new();
        let system_text: String = messages
            .iter()
            .filter(|m| matches!(m.role, Role::System))
            .map(|m| m.content.as_str())
            .collect::<Vec<_>>()
            .join("\n");
        if !system_text.is_empty() {
            out.push(json!({ "role": "system", "content": system_text }));
        }
        for m in messages {
            match m.role {
                Role::System => {}
                Role::User => out.push(json!({ "role": "user", "content": m.content })),
                Role::Assistant => out.push(json!({ "role": "assistant", "content": m.content })),
            }
        }
        out
    }
}

#[async_trait]
impl LlmClient for LlamaCppClient {
    async fn chat_completion(
        &self,
        messages: Vec<LlmMessage>,
        tools: Option<Vec<ToolDefinition>>,
    ) -> Result<LlmResponse, LlmError> {
        let mut oai_messages: Vec<serde_json::Value> = Vec::new();

        // Fold tool instructions into the system message — llama.cpp server's
        // OpenAI-compatible endpoint has no first-class "tools" param the way
        // the Anthropic/OpenAI APIs do, so the schema has to travel as text
        // and get enforced by the JSON grammar below instead.
        let mut system_text = String::new();
        for m in &messages {
            if let Role::System = m.role {
                system_text.push_str(&m.content);
                system_text.push('\n');
            }
        }
        if let Some(tools) = &tools {
            system_text.push_str("\n\n");
            system_text.push_str(&Self::render_tool_instructions(tools));
        }
        if !system_text.is_empty() {
            oai_messages.push(json!({ "role": "system", "content": system_text }));
        }
        for m in &messages {
            match m.role {
                Role::System => {} // already folded in above
                Role::User => oai_messages.push(json!({ "role": "user", "content": m.content })),
                Role::Assistant => {
                    oai_messages.push(json!({ "role": "assistant", "content": m.content }))
                }
            }
        }

        let mut body = json!({
            "messages": oai_messages,
            "temperature": 0.2,
            "max_tokens": 1024,
        });

        // Force valid JSON when we're expecting a tool call. `grammar` and
        // `response_format` are both llama.cpp server extensions to the
        // OpenAI-compatible endpoint; sending both maximizes compatibility
        // across server versions.
        if tools.is_some() {
            body["grammar"] = json!(JSON_OBJECT_GRAMMAR);
            body["response_format"] = json!({ "type": "json_object" });
        }

        let resp = self
            .http
            .post(format!("{}/v1/chat/completions", self.chat_base_url))
            .json(&body)
            .send()
            .await?;

        if !resp.status().is_success() {
            let status = resp.status();
            let text = resp.text().await.unwrap_or_default();
            return Err(LlmError::Api(format!(
                "llama.cpp server returned {status}: {text}"
            )));
        }

        let data: serde_json::Value = resp.json().await?;

        // println!(
        //     "chat : {}",
        //     serde_json::to_string_pretty(&data).unwrap()
        // );

        //
        // let content = data
        //     .get("choices")
        //     .and_then(|c| c.get(0))
        //     .and_then(|c| c.get("message"))
        //     .and_then(|m| m.get("content"))
        //     .and_then(|c| c.as_str())
        //     .ok_or_else(|| LlmError::Parse("missing choices[0].message.content".into()))?
        //     .trim()
        //     .to_string();
        let message = data
            .get("choices")
            .and_then(|c| c.get(0))
            .and_then(|c| c.get("message"))
            .ok_or_else(|| LlmError::Parse("missing choices[0].message".into()))?;

        let content = message
            .get("content")
            .and_then(|c| c.as_str())
            .filter(|s| !s.trim().is_empty())
            .or_else(|| message.get("reasoning_content").and_then(|c| c.as_str()))
            .ok_or_else(|| LlmError::Parse("missing message content".into()))?
            .trim()
            .to_string();

        // With grammar enforcement `content` should already be a bare JSON
        // object, but strip code fences defensively in case a model ignores
        // the grammar or none was requested.
        let cleaned = content
            .trim_start_matches("```json")
            .trim_start_matches("```")
            .trim_end_matches("```")
            .trim();

        if let Ok(parsed) = serde_json::from_str::<serde_json::Value>(cleaned) {
            if let Some(tool_name) = parsed.get("tool").and_then(|t| t.as_str()) {
                return Ok(LlmResponse {
                    text: String::new(),
                    tool_call: Some(ToolCallRequest {
                        name: tool_name.to_string(),
                        arguments: parsed.get("arguments").cloned().unwrap_or(json!({})),
                    }),
                });
            }
        }

        // Not a recognizable tool call — surface as plain text so the
        // orchestrator logs it as a Thought and gets another turn.
        Ok(LlmResponse {
            text: content,
            tool_call: None,
        })
    }

    async fn embed(&self, text: &str) -> Result<Vec<f32>, LlmError> {
        // let resp = self
        //     .http
        //     .post(format!("{}/v1/embeddings", self.embedding_base_url))
        //     .json(&json!({ "content": text }))
        //     .send()
        //     .await?;

        let resp = self
            .http
            .post(format!("{}/v1/embeddings", self.embedding_base_url))
            .json(&json!({
                "input": text
            }))
            .send()
            .await?;

        if !resp.status().is_success() {
            let status = resp.status();
            let text = resp.text().await.unwrap_or_default();
            return Err(LlmError::Api(format!(
                "llama.cpp embedding server returned {status}: {text}"
            )));
        }

        let data: serde_json::Value = resp.json().await?;
        // tracing::debug!(
        //     response = ?data,
        //     "llama embedding response"
        // );
        //println!("Embedding JSON: {}", data);
        extract_embedding(&data)
            .ok_or_else(|| LlmError::Parse("could not find embedding array in response".into()))
    }

    async fn stream_chat_completion(
        &self,
        messages: Vec<LlmMessage>,
    ) -> Result<BoxStream<'static, Result<StreamDelta, LlmError>>, LlmError> {
        let oai_messages = Self::render_oai_messages(&messages);
        let body = json!({
            "messages": oai_messages,
            "temperature": 0.4,
            "max_tokens": 4024,
            "stream": true,
            // No grammar/response_format here — this is free-form prose, the
            // whole point of this method vs chat_completion.
        });

        let resp = self
            .http
            .post(format!("{}/v1/chat/completions", self.chat_base_url))
            .json(&body)
            .send()
            .await?;

        if !resp.status().is_success() {
            let status = resp.status();
            let text = resp.text().await.unwrap_or_default();
            return Err(LlmError::Api(format!(
                "llama.cpp server returned {status}: {text}"
            )));
        }

        let byte_stream = resp.bytes_stream();

        // llama.cpp's streaming endpoint emits standard SSE frames:
        //   data: {"choices":[{"delta":{"content":"..."}}]}
        //   data: [DONE]
        // separated by blank lines. We buffer raw bytes until we have a full
        // line, since chunk boundaries don't align with line boundaries.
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
                            // if let Some(token) = json
                            //     .get("choices")
                            //     .and_then(|c| c.get(0))
                            //     .and_then(|c| c.get("delta"))
                            //     .and_then(|d| d.get("content"))
                            //     .and_then(|c| c.as_str())
                            // {
                            //     if !token.is_empty() {
                            //         yield Ok(StreamDelta::Token(token.to_string()));
                            //     }
                            // }



                            let Some(delta) = json
                                .get("choices")
                                .and_then(|c| c.get(0))
                                .and_then(|c| c.get("delta"))
                            else {
                                continue;
                            };
                            if let Some(reasoning) = delta
                                .get("reasoning_content")
                                .and_then(|v| v.as_str())
                            {
                                if !reasoning.is_empty() {
                                    yield Ok(StreamDelta::Reasoning(reasoning.to_string()));
                                }
                            }

                            if let Some(content) = delta
                                .get("content")
                                .and_then(|v| v.as_str())
                            {
                                if !content.is_empty() {
                                    yield Ok(StreamDelta::Token(content.to_string()));
                                }
                            }
                        }
                        Err(e) => {
                            yield Err(LlmError::Parse(format!("bad SSE chunk from llama.cpp: {e}")));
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

/// llama.cpp server's /embedding response shape has changed across versions
/// (a flat "embedding" array in older builds, a list of per-token/pooled
/// arrays in newer ones under "embedding" or nested in a "data" list mirroring
/// the OpenAI /v1/embeddings shape). Handle the common shapes defensively.

pub(super) fn extract_embedding(data: &serde_json::Value) -> Option<Vec<f32>> {
    // OpenAI-compatible shape: { "data": [ { "embedding": [...] } ] }
    if let Some(v) = data
        .get("data")
        .and_then(|d| d.get(0))
        .and_then(|d| d.get("embedding"))
        .and_then(|e| e.as_array())
    {
        return Some(
            v.iter()
                .filter_map(|x| x.as_f64().map(|f| f as f32))
                .collect(),
        );
    }

    // Native shape: { "embedding": [...] }
    if let Some(arr) = data.get("embedding").and_then(|e| e.as_array()) {
        // Could be a flat array of numbers, or an array-of-arrays (per-token);
        // in the latter case take the first (pooled) row.
        if arr.first().map(|v| v.is_array()).unwrap_or(false) {
            return arr[0].as_array().map(|inner| {
                inner
                    .iter()
                    .filter_map(|x| x.as_f64().map(|f| f as f32))
                    .collect()
            });
        }
        return Some(
            arr.iter()
                .filter_map(|x| x.as_f64().map(|f| f as f32))
                .collect(),
        );
    }

    None
}
