use std::{collections::HashMap, sync::Arc};

use secrecy::Secret;
use sqlx::{PgPool, Row};
use tokio::sync::RwLock;
use uuid::Uuid;

use crate::{
    error::{DbError, RagError},
    llm::LlmClient,
    rag::vector_store::VectorStore,
};

use super::{
    mysql::MySqlExecutor,
    postgres::PostgresExecutor,
    sqlite::SqliteExecutor,
    types::{DatabaseConnectionConfig, DatabaseKind},
    SqlExecutor,
};

pub struct DatabaseRegistry {
    executors: RwLock<HashMap<Uuid, Arc<dyn SqlExecutor>>>,
    app_pool: PgPool,
}

impl DatabaseRegistry {
    /// Loads saved connection configs from the app database and opens a
    /// pool + executor for each. Failures on individual connections are
    /// logged, not fatal, so one bad connection string doesn't block boot.
    pub async fn bootstrap(app_pool: &PgPool) -> Result<Self, DbError> {
        let rows = sqlx::query(
            "SELECT id, name, kind, connection_string, schema_cache FROM database_connections",
        )
        .fetch_all(app_pool)
        .await?;

        let mut executors: HashMap<Uuid, Arc<dyn SqlExecutor>> = HashMap::new();
        for row in rows {
            let id: Uuid = row.try_get("id")?;
            let kind_str: String = row.try_get("kind")?;
            let connection_string: String = row.try_get("connection_string")?;
            let kind = match kind_str.as_str() {
                "postgres" => DatabaseKind::Postgres,
                "mysql" => DatabaseKind::MySql,
                "sqlite" => DatabaseKind::Sqlite,
                _ => continue,
            };
            let cfg = DatabaseConnectionConfig {
                id,
                name: row.try_get("name")?,
                kind,
                connection_string: Secret::new(connection_string),
                schema_cache: None,
            };

            match Self::connect(&cfg).await {
                Ok(executor) => {
                    executors.insert(id, executor);
                }
                Err(e) => {
                    tracing::warn!(database_id = %id, error = %e, "failed to connect during bootstrap")
                }
            }
        }

        Ok(Self {
            executors: RwLock::new(executors),
            app_pool: app_pool.clone(),
        })
    }

    async fn connect(cfg: &DatabaseConnectionConfig) -> Result<Arc<dyn SqlExecutor>, DbError> {
        Ok(match cfg.kind {
            DatabaseKind::Postgres => Arc::new(PostgresExecutor::connect(cfg).await?),
            DatabaseKind::MySql => Arc::new(MySqlExecutor::connect(cfg).await?),
            DatabaseKind::Sqlite => Arc::new(SqliteExecutor::connect(cfg).await?),
        })
    }

    pub async fn get(&self, id: &Uuid) -> Option<Arc<dyn SqlExecutor>> {
        self.executors.read().await.get(id).cloned()
    }

    /// Registers a new database at runtime: connects, stores the config,
    /// and returns the id so the caller can trigger indexing.
    pub async fn register(&self, cfg: DatabaseConnectionConfig) -> Result<Uuid, DbError> {
        let executor = Self::connect(&cfg).await?;
        self.executors.write().await.insert(cfg.id, executor);
        Ok(cfg.id)
    }

    pub async fn list_ids(&self) -> Vec<Uuid> {
        self.executors.read().await.keys().copied().collect()
    }

    /// Re-runs schema introspection for every registered database and
    /// (re)indexes it into the vector store. Called on startup and whenever
    /// a user hits "reindex" after their schema changes.
    pub async fn reindex_all(
        &self,
        vector_store: Arc<dyn VectorStore>,
        llm: Arc<dyn LlmClient>,
    ) -> Result<(), RagError> {
        let ids = self.list_ids().await;
        for id in ids {
            if let Some(executor) = self.get(&id).await {
                match executor.introspect_schema().await {
                    Ok(schema) => {
                        let items =
                            crate::rag::indexer::build_schema_chunks(id, &schema, llm.as_ref())
                                .await?;
                        vector_store.upsert(items).await?;
                    }
                    Err(e) => {
                        tracing::warn!(database_id = %id, error = %e, "schema introspection failed")
                    }
                }
            }
        }
        Ok(())
    }
}
