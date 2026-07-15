use std::convert::Infallible;

use axum::{
    extract::{Path, State},
    http::{HeaderName, HeaderValue},
    response::{
        sse::{Event, KeepAlive},
        IntoResponse, Response, Sse,
    },
    Json,
};
use serde::{Deserialize, Serialize};
use tokio_stream::{wrappers::ReceiverStream, StreamExt};
use uuid::Uuid;

use crate::{
    agent::{AgentEvent, AgentState, AgentStatus},
    api::auth::CurrentUser,
    chat::{Conversation, ConversationSummary, MessageContent, MessageRole},
    error::AppError,
    AppState,
};

#[derive(Debug, Deserialize)]
pub struct CreateConversationRequest {
    pub title: Option<String>,
    #[serde(default)]
    pub active_database_ids: Vec<Uuid>,
}

#[derive(Debug, Serialize)]
pub struct CreateConversationResponse {
    pub id: Uuid,
}

/// `user_id` now comes from the authenticated session (`CurrentUser`)
/// instead of the request body — a client can no longer create, or later
/// read/post into, a conversation on someone else's behalf.
pub async fn create_conversation(
    State(state): State<AppState>,
    user: CurrentUser,
    Json(payload): Json<CreateConversationRequest>,
) -> Result<Json<CreateConversationResponse>, AppError> {
    let title = payload
        .title
        .unwrap_or_else(|| "New conversation".to_string());
    let id = state
        .conversation_store
        .create(user.id, &title, &payload.active_database_ids)
        .await?;
    Ok(Json(CreateConversationResponse { id }))
}

/// Lists the calling user's own conversations (most recently updated
/// first) so a client can show conversation history and let the user pick
/// a UUID to resume — there was previously no way to enumerate these.
pub async fn list_conversations(
    State(state): State<AppState>,
    user: CurrentUser,
) -> Result<Json<Vec<ConversationSummary>>, AppError> {
    Ok(Json(state.conversation_store.list_for_user(user.id).await?))
}

pub async fn get_conversation(
    State(state): State<AppState>,
    user: CurrentUser,
    Path(id): Path<Uuid>,
) -> Result<Json<Conversation>, AppError> {
    state.conversation_store.assert_owner(id, user.id).await?;
    Ok(Json(state.conversation_store.get(id).await?))
}

#[derive(Debug, Deserialize)]
pub struct SendMessageRequest {
    pub content: String,
}

/// Streams the agent's reasoning back as Server-Sent Events, one `AgentStep`
/// per event. The Next.js client renders these live (thought / tool call /
/// tool result / final answer) instead of waiting for the whole run.
pub async fn send_message(
    State(state): State<AppState>,
    user: CurrentUser,
    Path(conversation_id): Path<Uuid>,
    Json(payload): Json<SendMessageRequest>,
) -> Result<Response, AppError> {
    state
        .conversation_store
        .assert_owner(conversation_id, user.id)
        .await?;

    let history = state
        .conversation_store
        .recent_history(conversation_id)
        .await?;
    state
        .conversation_store
        .append_message(
            conversation_id,
            MessageRole::User,
            &MessageContent::Text(payload.content.clone()),
        )
        .await?;

    let orchestrator = state.orchestrator.clone();
    let store = state.conversation_store.clone();

    let mut agent_state = AgentState {
        id: Uuid::new_v4(),
        conversation_id,
        user_query: payload.content,
        history,
        status: AgentStatus::Planning,
        steps: vec![],
        max_iterations: 8,
    };

    let (tx, rx) = tokio::sync::mpsc::channel::<AgentEvent>(64);

    tokio::spawn(async move {
        if let Err(e) = orchestrator.run_streaming(&mut agent_state, tx).await {
            tracing::error!(error = %e, "agent run failed");
            agent_state.status = AgentStatus::Failed(e.to_string());
        }
        if let Err(e) = store.save_agent_result(&agent_state).await {
            tracing::error!(error = %e, "failed to persist agent result");
        }
    });

    let stream = ReceiverStream::new(rx).map(|event| {
        let (name, data) = match &event {
            AgentEvent::Step(_) => ("step", serde_json::to_string(&event)),
            AgentEvent::Token(text) => ("token", Ok(text.clone())),
            AgentEvent::Done => ("done", Ok(String::new())),
            AgentEvent::Reasoning(text) => ("reasoning", Ok(text.clone())),
            AgentEvent::ToolProgress { .. } => ("tool_progress", serde_json::to_string(&event)),
        };
        let payload = data.unwrap_or_default();
        // Ok(Event::default().event(name).data(payload))
        Ok::<_, Infallible>(Event::default().event(name).data(payload))
    });

    let sse = Sse::new(stream).keep_alive(KeepAlive::default());
    let mut response = sse.into_response();

    // Belt-and-suspenders against anything sitting in front of this
    // (a reverse proxy, CDN, or misconfigured compression middleware)
    // buffering the response instead of flushing it chunk-by-chunk.
    let headers = response.headers_mut();
    headers.insert(
        axum::http::header::CACHE_CONTROL,
        HeaderValue::from_static("no-cache, no-transform"),
    );
    headers.insert(
        HeaderName::from_static("x-accel-buffering"),
        HeaderValue::from_static("no"),
    );
    Ok(response)
}
