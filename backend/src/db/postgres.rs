use crate::error::DbError;
use async_trait::async_trait;
use indexmap::IndexMap;
use secrecy::ExposeSecret;
use sqlx::Column;
use sqlx::{postgres::PgPoolOptions, PgPool, Row};
use std::time::Instant;

use super::{
    types::{
        contains_write_operation, ColumnSchema, DatabaseConnectionConfig, DatabaseSchema,
        ForeignKeyRef, QueryResult, SqlDialect, TableSchema,
    },
    SqlExecutor,
};

pub struct PostgresExecutor {
    pool: PgPool,
}

impl PostgresExecutor {
    pub async fn connect(cfg: &DatabaseConnectionConfig) -> Result<Self, DbError> {
        let pool = PgPoolOptions::new()
            .max_connections(5)
            .connect(cfg.connection_string.expose_secret())
            .await?;
        Ok(Self { pool })
    }
}

#[async_trait]
impl SqlExecutor for PostgresExecutor {
    async fn introspect_schema(&self) -> Result<DatabaseSchema, DbError> {
        let column_rows = sqlx::query(
            r#"
            SELECT
                c.table_name,
                c.column_name,
                c.data_type,
                (c.is_nullable = 'YES') AS nullable,
                COALESCE(tc.constraint_type, '') AS key_type
            FROM information_schema.columns c
            LEFT JOIN information_schema.key_column_usage kcu
                ON c.table_name = kcu.table_name AND c.column_name = kcu.column_name
                AND c.table_schema = kcu.table_schema
            LEFT JOIN information_schema.table_constraints tc
                ON kcu.constraint_name = tc.constraint_name
            WHERE c.table_schema = 'public'
            ORDER BY c.table_name, c.ordinal_position
            "#,
        )
        .fetch_all(&self.pool)
        .await?;

        let mut tables: IndexMap<String, TableSchema> = IndexMap::new();
        for row in &column_rows {
            let table_name: String = row.try_get("table_name")?;
            let column_name: String = row.try_get("column_name")?;
            let data_type: String = row.try_get("data_type")?;
            let nullable: bool = row.try_get("nullable")?;
            let key_type: String = row.try_get("key_type")?;

            let table = tables
                .entry(table_name.clone())
                .or_insert_with(|| TableSchema {
                    name: table_name.clone(),
                    columns: vec![],
                    primary_keys: vec![],
                    foreign_keys: vec![],
                    description: None,
                });

            if key_type == "PRIMARY KEY" {
                table.primary_keys.push(column_name.clone());
            }
            table.columns.push(ColumnSchema {
                name: column_name,
                data_type,
                nullable,
                description: None,
            });
        }

        let fk_rows = sqlx::query(
            r#"
            SELECT
                tc.table_name,
                kcu.column_name,
                ccu.table_name AS foreign_table_name,
                ccu.column_name AS foreign_column_name
            FROM information_schema.table_constraints tc
            JOIN information_schema.key_column_usage kcu
                ON tc.constraint_name = kcu.constraint_name
            JOIN information_schema.constraint_column_usage ccu
                ON tc.constraint_name = ccu.constraint_name
            WHERE tc.constraint_type = 'FOREIGN KEY' AND tc.table_schema = 'public'
            "#,
        )
        .fetch_all(&self.pool)
        .await?;

        for row in &fk_rows {
            let table_name: String = row.try_get("table_name")?;
            let column: String = row.try_get("column_name")?;
            let references_table: String = row.try_get("foreign_table_name")?;
            let references_column: String = row.try_get("foreign_column_name")?;
            if let Some(table) = tables.get_mut(&table_name) {
                table.foreign_keys.push(ForeignKeyRef {
                    column,
                    references_table,
                    references_column,
                });
            }
        }

        Ok(DatabaseSchema {
            tables: tables.into_values().collect(),
        })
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
                // Fall back to string decoding for any type we don't special-case;
                // good enough for a read-only text2sql result viewer.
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
                    .or_else(|_| {
                        row.try_get::<Option<bool>, _>(i).map(|v| {
                            v.map(serde_json::Value::Bool)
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
        SqlDialect::Postgres
    }
}
