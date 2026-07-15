use serde_json::json;
use uuid::Uuid;

use crate::{error::AppError, llm::ToolDefinition};

use super::ToolCall;

pub fn tool_definitions() -> Vec<ToolDefinition> {
    vec![
        ToolDefinition {
            name: "retrieve_schema".into(),
            description: "Search indexed table/column descriptions and past question->SQL examples relevant to the user's question. Call this before generating SQL.".into(),
            parameters: json!({
                "type": "object",
                "properties": {
                    "query": { "type": "string" },
                    "database_id": { "type": "string", "description": "Optional. Restrict search to one database's index." },
                    "top_k": { "type": "integer", "default": 5 }
                },
                "required": ["query"]
            }),
        },
        ToolDefinition {
            name: "generate_sql".into(),
            description: "Generate a SQL query for the target database given natural language intent and retrieved schema context.".into(),
            parameters: json!({
                "type": "object",
                "properties": {
                    "natural_language": { "type": "string" },
                    "schema_context": { "type": "string" },
                    "database_id": { "type": "string" }
                },
                "required": ["natural_language", "schema_context", "database_id"]
            }),
        },
        ToolDefinition {
            name: "validate_sql".into(),
            description: "Statically validate SQL before execution (syntax, and that it is read-only).".into(),
            parameters: json!({
                "type": "object",
                "properties": {
                    "sql": { "type": "string" },
                    "database_id": { "type": "string" }
                },
                "required": ["sql", "database_id"]
            }),
        },
        ToolDefinition {
            name: "execute_sql".into(),
            description: "Execute a validated, read-only SQL query against the target database and return rows.".into(),
            parameters: json!({
                "type": "object",
                "properties": {
                    "database_id": { "type": "string" },
                    "sql": { "type": "string" }
                },
                "required": ["database_id", "sql"]
            }),
        },
        ToolDefinition {
            name: "final_answer".into(),
            description: "Give the final natural-language answer once you have enough information. Always call this to end the turn.".into(),
            parameters: json!({
                "type": "object",
                "properties": { "content": { "type": "string" } },
                "required": ["content"]
            }),
        },
    ]
}

pub enum ParsedCall {
    Tool(ToolCall),
    Final(String),
}

pub fn parse_tool_call(name: &str, mut args: serde_json::Value) -> Result<ParsedCall, AppError> {
    let normalized = name.replace('_', "").to_ascii_lowercase();

    // Support models returning:
    // {"tool":"RetrieveSchema","query":"..."}
    // instead of:
    // {"tool":"retrieve_schema","arguments":{"query":"..."}}

    if !args.get("arguments").is_some() {
        if let Some(obj) = args.as_object_mut() {
            obj.remove("tool");
        }
    } else {
        args = args["arguments"].clone();
    }

    match normalized.as_str() {
        //
        // "retrieve_schema" => Ok(ParsedCall::Tool(ToolCall::RetrieveSchema {
        //     query: field_str(&args, "query")?,
        //     database_id: field_uuid_opt(&args, "database_id"),
        //     top_k: args.get("top_k").and_then(|v| v.as_u64()).unwrap_or(5) as usize,
        // })),
        // "generate_sql" => Ok(ParsedCall::Tool(ToolCall::GenerateSql {
        //     natural_language: field_str(&args, "natural_language")?,
        //     schema_context: field_str(&args, "schema_context")?,
        //     database_id: field_uuid(&args, "database_id")?,
        // })),
        // "validate_sql" => Ok(ParsedCall::Tool(ToolCall::ValidateSql {
        //     sql: field_str(&args, "sql")?,
        //     database_id: field_uuid(&args, "database_id")?,
        // })),
        // "execute_sql" => Ok(ParsedCall::Tool(ToolCall::ExecuteSql {
        //     database_id: field_uuid(&args, "database_id")?,
        //     sql: field_str(&args, "sql")?,
        // })),
        // "final_answer" => Ok(ParsedCall::Final(field_str(&args, "content")?)),
        // other => Err(AppError::UnknownTool(other.to_string())),
        "retrieveschema" => {
            println!(
                "
>>>>>>>>> Tool Called : retrieve_schema <<<<<<<<<
"
            );
            Ok(ParsedCall::Tool(ToolCall::RetrieveSchema {
                query: field_str(&args, "query")?,
                database_id: field_uuid_opt(&args, "database_id"),
                top_k: args.get("top_k").and_then(|v| v.as_u64()).unwrap_or(5) as usize,
            }))
        }

        "generatesql" => {
            println!(
                "
>>>>>>>>> Tool Called : generate_sql <<<<<<<<<
"
            );
            Ok(ParsedCall::Tool(ToolCall::GenerateSql {
                natural_language: field_str(&args, "natural_language")?,
                schema_context: field_str(&args, "schema_context")?,
                database_id: field_uuid(&args, "database_id")?,
            }))
        }

        "validatesql" => {
            println!(
                "
>>>>>>>>> Tool Called : validate_sql <<<<<<<<<
"
            );
            Ok(ParsedCall::Tool(ToolCall::ValidateSql {
                sql: field_str(&args, "sql")?,
                database_id: field_uuid(&args, "database_id")?,
            }))
        }

        "executesql" => {
            println!(
                "
>>>>>>>>> Tool Called : execute_sql <<<<<<<<<
"
            );
            Ok(ParsedCall::Tool(ToolCall::ExecuteSql {
                database_id: field_uuid(&args, "database_id")?,
                sql: field_str(&args, "sql")?,
            }))
        }

        "finalanswer" => Ok(ParsedCall::Final(field_str(&args, "content")?)),

        other => Err(AppError::UnknownTool(other.to_string())),
    }
}

// fn field_str(args: &serde_json::Value, key: &str) -> Result<String, AppError> {
//     args.get(key)
//         .and_then(|v| v.as_str())
//         .map(|s| s.to_string())
//         .ok_or_else(|| AppError::BadRequest(format!("missing field `{key}` in tool call")))
// }

fn field_str(args: &serde_json::Value, key: &str) -> Result<String, AppError> {
    println!("Looking for field: {}", key);
    println!("Arguments: {}", serde_json::to_string_pretty(args).unwrap());

    match args.get(key).and_then(|v| v.as_str()) {
        Some(value) => {
            println!("Found {} = {}", key, value);
            Ok(value.to_string())
        }
        None => {
            println!("Missing field: {}", key);
            Err(AppError::BadRequest(format!(
                "missing field `{key}` in tool call"
            )))
        }
    }
}

fn field_uuid(args: &serde_json::Value, key: &str) -> Result<Uuid, AppError> {
    let s = field_str(args, key)?;
    Uuid::parse_str(&s)
        .map_err(|_| AppError::BadRequest(format!("field `{key}` is not a valid uuid")))
}

fn field_uuid_opt(args: &serde_json::Value, key: &str) -> Option<Uuid> {
    args.get(key)
        .and_then(|v| v.as_str())
        .and_then(|s| Uuid::parse_str(s).ok())
}
