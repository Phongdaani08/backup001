use async_trait::async_trait;
use sqlx::{PgPool, Row};

use crate::error::RagError;

use super::{ChunkSource, EmbeddedItem, RetrievedChunk, VectorFilter};

#[async_trait]
pub trait VectorStore: Send + Sync {
    async fn upsert(&self, items: Vec<EmbeddedItem>) -> Result<(), RagError>;
    async fn search(
        &self,
        query_embedding: Vec<f32>,
        top_k: usize,
        filter: Option<VectorFilter>,
    ) -> Result<Vec<RetrievedChunk>, RagError>;
}

/// Stores embeddings alongside the app's own metadata using the pgvector
/// extension, so there's no separate vector DB to run in dev/prod.
pub struct PgVectorStore {
    pool: PgPool,
}

impl PgVectorStore {
    pub fn new(pool: PgPool) -> Self {
        Self { pool }
    }
}

fn to_pgvector_literal(embedding: &[f32]) -> String {
    let joined = embedding
        .iter()
        .map(|f| f.to_string())
        .collect::<Vec<_>>()
        .join(",");
    format!("[{joined}]")
}

#[async_trait]
impl VectorStore for PgVectorStore {
    async fn upsert(&self, items: Vec<EmbeddedItem>) -> Result<(), RagError> {
        let mut tx = self.pool.begin().await?;
        for item in items {
            let source_json = serde_json::to_value(&item.source)
                .map_err(|e| RagError::Embedding(e.to_string()))?;
            let vector_literal = to_pgvector_literal(&item.embedding);

            sqlx::query(
                r#"
                INSERT INTO rag_items (id, database_id, source, content, embedding)
                VALUES ($1, $2, $3, $4, $5::vector)
                ON CONFLICT (id) DO UPDATE SET
                    source = EXCLUDED.source,
                    content = EXCLUDED.content,
                    embedding = EXCLUDED.embedding
                "#,
            )
            .bind(item.id)
            .bind(item.database_id)
            .bind(source_json)
            .bind(&item.content)
            .bind(&vector_literal)
            .execute(&mut *tx)
            .await?;
        }
        tx.commit().await?;
        Ok(())
    }

    async fn search(
        &self,
        query_embedding: Vec<f32>,
        top_k: usize,
        filter: Option<VectorFilter>,
    ) -> Result<Vec<RetrievedChunk>, RagError> {
        let vector_literal = to_pgvector_literal(&query_embedding);

        let rows = if let Some(ids) = filter.and_then(|f| f.database_ids) {
            sqlx::query(
                r#"
                SELECT content, source, 1 - (embedding <=> $1::vector) AS score
                FROM rag_items
                WHERE database_id = ANY($2)
                ORDER BY embedding <=> $1::vector
                LIMIT $3
                "#,
            )
            .bind(&vector_literal)
            .bind(&ids)
            .bind(top_k as i64)
            .fetch_all(&self.pool)
            .await?
        } else {
            sqlx::query(
                r#"
                SELECT content, source, 1 - (embedding <=> $1::vector) AS score
                FROM rag_items
                ORDER BY embedding <=> $1::vector
                LIMIT $2
                "#,
            )
            .bind(&vector_literal)
            .bind(top_k as i64)
            .fetch_all(&self.pool)
            .await?
        };

        rows.into_iter()
            .map(|row| {
                let content: String = row.try_get("content")?;
                let source_json: serde_json::Value = row.try_get("source")?;
                let score: f64 = row.try_get("score")?;
                let source: ChunkSource = serde_json::from_value(source_json)
                    .map_err(|e| sqlx::Error::Decode(Box::new(e)))?;
                Ok(RetrievedChunk {
                    content,
                    source,
                    score: score as f32,
                })
            })
            .collect::<Result<Vec<_>, sqlx::Error>>()
            .map_err(RagError::from)
    }
}
