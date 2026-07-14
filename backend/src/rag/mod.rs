pub mod indexer;
pub mod vector_store;

use serde::{Deserialize, Serialize};
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct EmbeddedItem {
    pub id: Uuid,
    pub database_id: Option<Uuid>,
    pub embedding: Vec<f32>,
    pub content: String,
    pub source: ChunkSource,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RetrievedChunk {
    pub content: String,
    pub source: ChunkSource,
    pub score: f32,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(tag = "kind")]
pub enum ChunkSource {
    TableSchema {
        database_id: Uuid,
        table_name: String,
    },
    ColumnDescription {
        database_id: Uuid,
        table_name: String,
        column_name: String,
    },
    QueryExample {
        question: String,
        sql: String,
    },
    Documentation {
        doc_id: Uuid,
    },
}

#[derive(Debug, Clone, Default, Serialize, Deserialize)]
pub struct VectorFilter {
    pub database_ids: Option<Vec<Uuid>>,
}
