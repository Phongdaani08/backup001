use sqlx::{PgPool, Row};
use uuid::Uuid;

use super::{Conversation, ConversationSummary, Message, MessageContent, MessageRole};
use crate::{
    agent::{AgentState, AgentStepKind},
    error::AppError,
    llm::{LlmMessage, Role as LlmRole},
};

const HISTORY_LIMIT: i64 = 20;

const HISTORY_MESSAGE_CHAR_CAP: usize = 800;

pub struct ConversationStore {
    pool: PgPool,
}

impl ConversationStore {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }

    pub fn pool(&self) -> &PgPool {
        &self.pool
    }

    pub async fn create(
        &self,
        user_id: Uuid,
        title: &str,
        active_database_ids: &[Uuid],
    ) -> Result<Uuid, AppError> {
        let row = sqlx::query(
            "INSERT INTO conversations (user_id, title, active_database_ids) VALUES ($1, $2, $3) RETURNING id",
        )
        .bind(user_id)
        .bind(title)
        .bind(active_database_ids)
        .fetch_one(&self.pool)
        .await
        .map_err(crate::error::DbError::Sqlx)?;
        Ok(row.try_get("id").map_err(crate::error::DbError::Sqlx)?)
    }

    pub async fn append_message(
        &self,
        conversation_id: Uuid,
        role: MessageRole,
        content: &MessageContent,
    ) -> Result<Uuid, AppError> {
        let role_str = match role {
            MessageRole::User => "user",
            MessageRole::Assistant => "assistant",
            MessageRole::System => "system",
            MessageRole::Tool => "tool",
        };
        let content_json = serde_json::to_value(content).map_err(|e| AppError::Other(e.into()))?;

        let row = sqlx::query("INSERT INTO messages (conversation_id, role, content) VALUES ($1, $2, $3) RETURNING id")
            .bind(conversation_id)
            .bind(role_str)
            .bind(content_json)
            .fetch_one(&self.pool)
            .await
            .map_err(crate::error::DbError::Sqlx)?;

        sqlx::query("UPDATE conversations SET updated_at = now() WHERE id = $1")
            .bind(conversation_id)
            .execute(&self.pool)
            .await
            .map_err(crate::error::DbError::Sqlx)?;

        Ok(row.try_get("id").map_err(crate::error::DbError::Sqlx)?)
    }

    /// Persists the full agent run (every step, for later inspection/audit)
    /// and appends its final answer as an assistant message in the thread.
    pub async fn recent_history(&self, conversation_id: Uuid) -> Result<Vec<LlmMessage>, AppError> {
        let rows = sqlx::query(
            "SELECT role, content FROM messages WHERE conversation_id = $1 ORDER BY created_at DESC LIMIT $2",
        )
        .bind(conversation_id)
        .bind(HISTORY_LIMIT)
        .fetch_all(&self.pool)
        .await
        .map_err(crate::error::DbError::Sqlx)?;

        let mut turns = Vec::new();
        for row in rows.into_iter().rev() {
            // oldest first
            let role_str: String = row.try_get("role").map_err(crate::error::DbError::Sqlx)?;
            let content_json: serde_json::Value = row
                .try_get("content")
                .map_err(crate::error::DbError::Sqlx)?;
            let content: MessageContent = match serde_json::from_value(content_json) {
                Ok(c) => c,
                Err(_) => continue, // skip anything that doesn't deserialize rather than fail the whole run
            };

            let Some(mut text) = condense_message_content(&content) else {
                continue;
            };
            if text.len() > HISTORY_MESSAGE_CHAR_CAP {
                text.truncate(HISTORY_MESSAGE_CHAR_CAP);
                text.push_str(" […]");
            }

            let role = match role_str.as_str() {
                "user" => LlmRole::User,
                _ => LlmRole::Assistant, // system/tool rows don't carry conversational content by this point
            };
            turns.push(LlmMessage {
                role,
                content: text,
            });
        }

        Ok(turns)
    }

    pub async fn save_agent_result(&self, state: &AgentState) -> Result<(), AppError> {
        let status_str = format!("{:?}", state.status);
        let steps_json =
            serde_json::to_value(&state.steps).map_err(|e| AppError::Other(e.into()))?;

        sqlx::query("INSERT INTO agent_runs (id, conversation_id, user_query, status, steps) VALUES ($1, $2, $3, $4, $5)")
            .bind(state.id)
            .bind(state.conversation_id)
            .bind(&state.user_query)
            .bind(status_str)
            .bind(steps_json)
            .execute(&self.pool)
            .await
            .map_err(crate::error::DbError::Sqlx)?;

        let generated_sql = state.steps.iter().find_map(|step| match &step.kind {
            crate::agent::AgentStepKind::ToolResult {
                result: crate::agent::ToolResult::GeneratedSql { sql },
            } => Some(sql.clone()),
            _ => None,
        });

        if let Some(sql) = generated_sql {
            let user_id = sqlx::query("SELECT user_id FROM conversations WHERE id = $1")
                .bind(state.conversation_id)
                .fetch_optional(&self.pool)
                .await
                .ok()
                .flatten()
                .and_then(|r| r.try_get::<Uuid, _>("user_id").ok());

            crate::api::auth::audit::log_audit(
                &self.pool,
                user_id,
                "Generated SQL",
                Some("database"),
                Some("Sales DW"),
                "SUCCESS",
                Some("127.0.0.1"),
                None,
                serde_json::json!({
                    "sql": sql,
                    "query": state.user_query,
                }),
            )
            .await;
        }

        self.append_message(
            state.conversation_id,
            MessageRole::Assistant,
            &MessageContent::AgentTrace(state.steps.clone()),
        )
        .await?;

        Ok(())
    }

    /// Returns an error unless `user_id` owns `conversation_id`. Every
    /// conversation-scoped route (read or write) should call this before
    /// touching the conversation, otherwise "memory" ends up shared by
    /// anyone who knows the UUID rather than scoped to the user.
    pub async fn assert_owner(&self, conversation_id: Uuid, user_id: Uuid) -> Result<(), AppError> {
        let owner: Uuid = sqlx::query_scalar("SELECT user_id FROM conversations WHERE id = $1")
            .bind(conversation_id)
            .fetch_optional(&self.pool)
            .await
            .map_err(crate::error::DbError::Sqlx)?
            .ok_or_else(|| AppError::NotFound(format!("conversation {conversation_id}")))?;

        if owner != user_id {
            return Err(AppError::Forbidden("not your conversation".to_string()));
        }
        Ok(())
    }

    /// Lists conversation summaries for a given user, most recently updated
    /// first — what the client needs to show "your past conversations" and
    /// let the user pick a UUID to resume.
    pub async fn list_for_user(&self, user_id: Uuid) -> Result<Vec<ConversationSummary>, AppError> {
        let rows = sqlx::query(
            "SELECT id, title, updated_at FROM conversations WHERE user_id = $1 ORDER BY updated_at DESC",
        )
        .bind(user_id)
        .fetch_all(&self.pool)
        .await
        .map_err(crate::error::DbError::Sqlx)?;

        rows.into_iter()
            .map(|row| {
                Ok(ConversationSummary {
                    id: row.try_get("id")?,
                    title: row.try_get("title")?,
                    updated_at: row.try_get("updated_at")?,
                })
            })
            .collect::<Result<Vec<_>, sqlx::Error>>()
            .map_err(|e| crate::error::DbError::Sqlx(e).into())
    }

    pub async fn get(&self, id: Uuid) -> Result<Conversation, AppError> {
        let convo_row = sqlx::query("SELECT * FROM conversations WHERE id = $1")
            .bind(id)
            .fetch_optional(&self.pool)
            .await
            .map_err(crate::error::DbError::Sqlx)?
            .ok_or_else(|| AppError::NotFound(format!("conversation {id}")))?;

        let message_rows = sqlx::query(
            "SELECT * FROM messages WHERE conversation_id = $1 ORDER BY created_at ASC",
        )
        .bind(id)
        .fetch_all(&self.pool)
        .await
        .map_err(crate::error::DbError::Sqlx)?;

        let messages = message_rows
            .into_iter()
            .map(|row| {
                let role_str: String = row.try_get("role")?;
                let role = match role_str.as_str() {
                    "user" => MessageRole::User,
                    "assistant" => MessageRole::Assistant,
                    "system" => MessageRole::System,
                    _ => MessageRole::Tool,
                };
                let content_json: serde_json::Value = row.try_get("content")?;
                let content: MessageContent = serde_json::from_value(content_json)
                    .map_err(|e| sqlx::Error::Decode(Box::new(e)))?;
                Ok(Message {
                    id: row.try_get("id")?,
                    role,
                    content,
                    created_at: row.try_get("created_at")?,
                })
            })
            .collect::<Result<Vec<_>, sqlx::Error>>()
            .map_err(crate::error::DbError::Sqlx)?;

        Ok(Conversation {
            id: convo_row
                .try_get("id")
                .map_err(crate::error::DbError::Sqlx)?,
            user_id: convo_row
                .try_get("user_id")
                .map_err(crate::error::DbError::Sqlx)?,
            title: convo_row
                .try_get("title")
                .map_err(crate::error::DbError::Sqlx)?,
            active_database_ids: convo_row
                .try_get("active_database_ids")
                .map_err(crate::error::DbError::Sqlx)?,
            messages,
            created_at: convo_row
                .try_get("created_at")
                .map_err(crate::error::DbError::Sqlx)?,
            updated_at: convo_row
                .try_get("updated_at")
                .map_err(crate::error::DbError::Sqlx)?,
        })
    }
}

fn condense_message_content(content: &MessageContent) -> Option<String> {
    match content {
        MessageContent::Text(text) => Some(text.clone()),
        MessageContent::SqlResult { explanation, .. } => Some(explanation.clone()),
        MessageContent::AgentTrace(steps) => steps.iter().rev().find_map(|step| match &step.kind {
            AgentStepKind::FinalAnswer { content } => Some(content.clone()),
            _ => None,
        }),
        MessageContent::Error(_) => None,
    }
}
