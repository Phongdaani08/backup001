use uuid::Uuid;

use crate::{db::DatabaseSchema, error::RagError, llm::LlmClient};

use super::{ChunkSource, EmbeddedItem};

/// Builds RAG chunks at two granularities per table:
///   1. a whole-table summary, good for broad "what tables track X" questions
///   2. one chunk per column with a description, good for precise
///      filter/aggregation questions ("which column has the discount %")
/// Mixing granularities like this retrieves noticeably better than a single
/// flattened blob per database.
pub async fn build_schema_chunks(
    database_id: Uuid,
    schema: &DatabaseSchema,
    llm: &dyn LlmClient,
) -> Result<Vec<EmbeddedItem>, RagError> {
    let mut pending: Vec<(String, ChunkSource)> = Vec::new();

    for table in &schema.tables {
        let column_list = table
            .columns
            .iter()
            .map(|c| c.name.as_str())
            .collect::<Vec<_>>()
            .join(", ");
        let table_text = format!(
            "Table `{}`{}. Columns: {}.{}",
            table.name,
            table
                .description
                .as_ref()
                .map(|d| format!(": {d}"))
                .unwrap_or_default(),
            column_list,
            if table.primary_keys.is_empty() {
                String::new()
            } else {
                format!(" Primary key: {}.", table.primary_keys.join(", "))
            }
        );
        pending.push((
            table_text,
            ChunkSource::TableSchema {
                database_id,
                table_name: table.name.clone(),
            },
        ));

        for column in &table.columns {
            let desc = column
                .description
                .clone()
                .unwrap_or_else(|| format!("{} column of type {}", column.name, column.data_type));
            let column_text = format!(
                "Column `{}.{}` ({}): {}",
                table.name, column.name, column.data_type, desc
            );
            pending.push((
                column_text,
                ChunkSource::ColumnDescription {
                    database_id,
                    table_name: table.name.clone(),
                    column_name: column.name.clone(),
                },
            ));
        }
    }

    let mut items = Vec::with_capacity(pending.len());
    for (content, source) in pending {
        let embedding = llm
            .embed(&content)
            .await
            .map_err(|e| RagError::Embedding(e.to_string()))?;
        items.push(EmbeddedItem {
            id: Uuid::new_v4(),
            database_id: Some(database_id),
            embedding,
            content,
            source,
        });
    }
    Ok(items)
}

/// Stores a successful (question, sql) pair so future similar questions can
/// retrieve it as a few-shot example — this tends to improve text2sql
/// accuracy more than most prompt tweaks, since it grounds the model in the
/// project's real join/naming conventions instead of generic SQL.
pub async fn index_query_example(
    database_id: Uuid,
    question: &str,
    sql: &str,
    llm: &dyn LlmClient,
) -> Result<EmbeddedItem, RagError> {
    let content = format!("Q: {question}\nSQL: {sql}");
    let embedding = llm
        .embed(&content)
        .await
        .map_err(|e| RagError::Embedding(e.to_string()))?;
    Ok(EmbeddedItem {
        id: Uuid::new_v4(),
        database_id: Some(database_id),
        embedding,
        content,
        source: ChunkSource::QueryExample {
            question: question.to_string(),
            sql: sql.to_string(),
        },
    })
}
