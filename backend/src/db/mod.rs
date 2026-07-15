pub mod mysql;
pub mod postgres;
pub mod registry;
pub mod session_store;
pub mod sqlite;
pub mod types;

pub use types::*;

use crate::error::DbError;
use async_trait::async_trait;

/// Uniform interface the agent uses to talk to any target database,
/// regardless of engine. Implementations live in postgres.rs / mysql.rs / sqlite.rs.
#[async_trait]
pub trait SqlExecutor: Send + Sync {
    async fn introspect_schema(&self) -> Result<DatabaseSchema, DbError>;
    async fn execute_query(&self, sql: &str) -> Result<QueryResult, DbError>;
    fn dialect(&self) -> SqlDialect;
}
