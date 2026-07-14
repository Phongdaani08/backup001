use axum::{
    extract::{Path, State},
    Json,
};
use secrecy::Secret;
use serde::{Deserialize, Serialize};
use sqlx::Row;
use uuid::Uuid;

use crate::{
    db::{DatabaseConnectionConfig, DatabaseKind},
    error::AppError,
    AppState,
};

#[derive(Debug, Deserialize)]
pub struct RegisterDatabaseRequest {
    pub name: String,
    pub kind: DatabaseKind,
    pub connection_string: String,
}

#[derive(Debug, Serialize)]
pub struct RegisterDatabaseResponse {
    pub id: Uuid,
}

pub async fn register(
    State(state): State<AppState>,
    Json(payload): Json<RegisterDatabaseRequest>,
) -> Result<Json<RegisterDatabaseResponse>, AppError> {
    let id = Uuid::new_v4();
    let kind_str = match payload.kind {
        DatabaseKind::Postgres => "postgres",
        DatabaseKind::MySql => "mysql",
        DatabaseKind::Sqlite => "sqlite",
    };

    // Persist first so it survives a restart, then connect + index.
    sqlx::query("INSERT INTO database_connections (id, name, kind, connection_string) VALUES ($1, $2, $3, $4)")
        .bind(id)
        .bind(&payload.name)
        .bind(kind_str)
        .bind(&payload.connection_string)
        .execute(state.conversation_store.pool())
        .await
        .map_err(crate::error::DbError::Sqlx)?;

    let cfg = DatabaseConnectionConfig {
        id,
        name: payload.name,
        kind: payload.kind,
        connection_string: Secret::new(payload.connection_string),
        schema_cache: None,
    };

    state
        .db_registry
        .register(cfg)
        .await
        .map_err(AppError::Db)?;
    reindex_one(&state, id).await?;

    Ok(Json(RegisterDatabaseResponse { id }))
}

pub async fn list(State(state): State<AppState>) -> Result<Json<Vec<Uuid>>, AppError> {
    Ok(Json(state.db_registry.list_ids().await))
}

pub async fn reindex(
    State(state): State<AppState>,
    Path(id): Path<Uuid>,
) -> Result<Json<serde_json::Value>, AppError> {
    reindex_one(&state, id).await?;
    Ok(Json(serde_json::json!({ "reindexed": id })))
}

async fn reindex_one(state: &AppState, id: Uuid) -> Result<(), AppError> {
    let executor = state
        .db_registry
        .get(&id)
        .await
        .ok_or_else(|| AppError::NotFound(format!("database {id}")))?;

    let schema = executor.introspect_schema().await.map_err(AppError::Db)?;
    let items =
        crate::rag::indexer::build_schema_chunks(id, &schema, state.orchestrator.llm.as_ref())
            .await
            .map_err(AppError::Rag)?;
    state
        .orchestrator
        .vector_store
        .upsert(items)
        .await
        .map_err(AppError::Rag)?;
    Ok(())
}
