use crate::error::DbError;
use async_trait::async_trait;
use secrecy::ExposeSecret;
use sqlx::Column;
use sqlx::{sqlite::SqlitePoolOptions, Row, SqlitePool};
use std::time::Instant;

use super::{
    types::{
        contains_write_operation, ColumnSchema, DatabaseConnectionConfig, DatabaseSchema,
        QueryResult, SqlDialect, TableSchema,
    },
    SqlExecutor,
};

pub struct SqliteExecutor {
    pool: SqlitePool,
}

impl SqliteExecutor {
    pub async fn connect(cfg: &DatabaseConnectionConfig) -> Result<Self, DbError> {
        let pool = SqlitePoolOptions::new()
            .max_connections(5)
            .connect(cfg.connection_string.expose_secret())
            .await?;
        Ok(Self { pool })
    }
}

#[async_trait]
impl SqlExecutor for SqliteExecutor {
    async fn introspect_schema(&self) -> Result<DatabaseSchema, DbError> {
        let table_rows = sqlx::query(
            "SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'",
        )
        .fetch_all(&self.pool)
        .await?;

        let mut tables = Vec::new();
        for trow in &table_rows {
            let table_name: String = trow.try_get("name")?;

            let col_rows = sqlx::query(&format!("PRAGMA table_info('{table_name}')"))
                .fetch_all(&self.pool)
                .await?;

            let mut columns = Vec::new();
            let mut primary_keys = Vec::new();
            for crow in &col_rows {
                let name: String = crow.try_get("name")?;
                let data_type: String = crow.try_get("type")?;
                let notnull: i64 = crow.try_get("notnull")?;
                let pk: i64 = crow.try_get("pk")?;
                if pk > 0 {
                    primary_keys.push(name.clone());
                }
                columns.push(ColumnSchema {
                    name,
                    data_type,
                    nullable: notnull == 0,
                    description: None,
                });
            }

            let fk_rows = sqlx::query(&format!("PRAGMA foreign_key_list('{table_name}')"))
                .fetch_all(&self.pool)
                .await?;
            let mut foreign_keys = Vec::new();
            for frow in &fk_rows {
                let references_table: String = frow.try_get("table")?;
                let column: String = frow.try_get("from")?;
                let references_column: String = frow.try_get("to")?;
                foreign_keys.push(super::types::ForeignKeyRef {
                    column,
                    references_table,
                    references_column,
                });
            }

            tables.push(TableSchema {
                name: table_name,
                columns,
                primary_keys,
                foreign_keys,
                description: None,
            });
        }

        Ok(DatabaseSchema { tables })
    }

    async fn execute_query(&self, sql: &str) -> Result<QueryResult, DbError> {
        if contains_write_operation(sql) {
            return Err(DbError::Rejected(
                "only read-only SELECT queries are permitted".into(),
            ));
        }
        let start = Instant::now();
        let rows = sqlx::query(sql).fetch_all(&self.pool).await?;

        let columns: Vec<String> = rows
            .first()
            .map(|r| r.columns().iter().map(|c| c.name().to_string()).collect())
            .unwrap_or_default();

        let mut json_rows = Vec::with_capacity(rows.len());
        for row in &rows {
            let mut values = Vec::with_capacity(row.len());
            for i in 0..row.len() {
                let value: serde_json::Value = row
                    .try_get::<Option<String>, _>(i)
                    .map(|v| {
                        v.map(serde_json::Value::String)
                            .unwrap_or(serde_json::Value::Null)
                    })
                    .or_else(|_| {
                        row.try_get::<Option<i64>, _>(i)
                            .map(|v| v.map(|n| n.into()).unwrap_or(serde_json::Value::Null))
                    })
                    .or_else(|_| {
                        row.try_get::<Option<f64>, _>(i).map(|v| {
                            v.map(serde_json::Value::from)
                                .unwrap_or(serde_json::Value::Null)
                        })
                    })
                    .unwrap_or(serde_json::Value::Null);
                values.push(value);
            }
            json_rows.push(values);
        }

        Ok(QueryResult {
            row_count: json_rows.len(),
            columns,
            rows: json_rows,
            execution_time_ms: start.elapsed().as_millis() as u64,
        })
    }

    fn dialect(&self) -> SqlDialect {
        SqlDialect::Sqlite
    }
}
