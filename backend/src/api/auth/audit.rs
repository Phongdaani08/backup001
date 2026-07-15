use crate::{error::AppError, AppState};
use axum::{
    extract::{Query, State},
    http::HeaderMap,
    Json,
};
use serde::{Deserialize, Serialize};
use sqlx::{PgPool, Row};
use uuid::Uuid;

#[derive(Debug, Deserialize)]
pub struct AuditLogsQuery {
    pub limit: Option<i64>,
    pub offset: Option<i64>,
    pub search: Option<String>,
    pub action: Option<String>,
    pub status: Option<String>,
}

#[derive(Debug, Serialize)]
pub struct AuditLogResponseItem {
    pub id: Uuid,
    pub timestamp: String,
    pub user: String,
    pub ip: String,
    pub action: String,
    pub target: String,
    pub status: String,
    pub avatar: String,
    pub payload: String,
}

#[derive(Debug, Serialize)]
pub struct PaginatedAuditLogsResponse {
    pub logs: Vec<AuditLogResponseItem>,
    pub total: i64,
}

pub async fn log_audit(
    pool: &PgPool,
    user_id: Option<Uuid>,
    action: &str,
    resource: Option<&str>,
    resource_id: Option<&str>,
    status: &str,
    ip: Option<&str>,
    ua: Option<&str>,
    details: serde_json::Value,
) {
    let _ = sqlx::query!(
        r#"
        INSERT INTO audit_logs (user_id, action, resource, resource_id, status, ip_address, user_agent, details)
        VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
        "#,
        user_id,
        action,
        resource,
        resource_id,
        status,
        ip,
        ua,
        details
    )
    .execute(pool)
    .await;
}

pub async fn list_audit_logs(
    State(state): State<AppState>,
    headers: HeaderMap,
    Query(query): Query<AuditLogsQuery>,
) -> Result<Json<PaginatedAuditLogsResponse>, AppError> {
    // 1. Authorize: Session validation and audit:read permission verification
    let mut jwt_token = String::new();
    if let Some(auth_val) = headers
        .get(axum::http::header::AUTHORIZATION)
        .and_then(|h| h.to_str().ok())
    {
        if auth_val.starts_with("Bearer ") {
            jwt_token = auth_val[7..].to_string();
        }
    }
    if jwt_token.is_empty() {
        if let Some(cookie_val) = headers
            .get(axum::http::header::COOKIE)
            .and_then(|h| h.to_str().ok())
        {
            if let Some(start) = cookie_val.find("genbi_session=") {
                let cookie_sub = &cookie_val[start + 14..];
                let end = cookie_sub.find(';').unwrap_or(cookie_sub.len());
                jwt_token = cookie_sub[..end].to_string();
            }
        }
    }

    if jwt_token.is_empty() {
        return Err(AppError::Unauthorized);
    }

    let mut authenticated = false;
    let mut permissions = Vec::new();

    // Attempt 1: Try decoding as JWT
    if let Ok(claims) = crate::api::auth::session::decode_jwt_token(&jwt_token) {
        authenticated = true;
        permissions = claims.permissions;
    } else {
        // Attempt 2: Try looking up in Redis session store (in case it is a session ID / UUID token)
        if let Some(session_json) = state.session_store.get_session(&jwt_token).await {
            if let Ok(session_data) =
                serde_json::from_str::<crate::api::auth::model::SessionData>(&session_json)
            {
                authenticated = true;
                permissions = session_data.user.permissions;
            }
        }
    }

    if !authenticated {
        return Err(AppError::Unauthorized);
    }

    if !permissions.iter().any(|p| p == "audit:read") {
        return Err(AppError::Forbidden(
            "You do not have permission to view audit logs".to_string(),
        ));
    }

    // 2. Query Total Count
    let mut count_builder = sqlx::QueryBuilder::new(
        "SELECT COUNT(*) FROM audit_logs a LEFT JOIN users u ON a.user_id = u.id",
    );

    // Build common filter conditions
    build_where_clauses(&mut count_builder, &query);

    let count_query = count_builder.build();
    let total: i64 = count_query
        .fetch_one(&state.app_pool)
        .await
        .map_err(crate::error::DbError::Sqlx)?
        .try_get(0)
        .map_err(crate::error::DbError::Sqlx)?;

    // 3. Query Logs list with Pagination
    let mut logs_builder = sqlx::QueryBuilder::new(
        r#"
        SELECT 
            a.id,
            a.timestamp,
            u.name as user_name,
            u.email as user_email,
            a.action,
            a.resource,
            a.resource_id,
            a.status,
            a.ip_address,
            a.details
        FROM audit_logs a
        LEFT JOIN users u ON a.user_id = u.id
        "#,
    );

    build_where_clauses(&mut logs_builder, &query);

    logs_builder.push(" ORDER BY a.timestamp DESC ");

    let limit = query.limit.unwrap_or(20);
    logs_builder.push(" LIMIT ");
    logs_builder.push_bind(limit);

    let offset = query.offset.unwrap_or(0);
    logs_builder.push(" OFFSET ");
    logs_builder.push_bind(offset);

    let logs_query = logs_builder.build();
    let rows = logs_query
        .fetch_all(&state.app_pool)
        .await
        .map_err(crate::error::DbError::Sqlx)?;

    let mut logs = Vec::new();
    for row in rows {
        let id: Uuid = row.try_get("id").map_err(crate::error::DbError::Sqlx)?;
        let timestamp_dt: chrono::DateTime<chrono::Utc> = row
            .try_get("timestamp")
            .map_err(crate::error::DbError::Sqlx)?;
        let user_name: Option<String> = row.try_get("user_name").ok();
        let user_email: Option<String> = row.try_get("user_email").ok();
        let action: String = row.try_get("action").map_err(crate::error::DbError::Sqlx)?;
        let resource: Option<String> = row.try_get("resource").ok();
        let resource_id: Option<String> = row.try_get("resource_id").ok();
        let status: String = row.try_get("status").map_err(crate::error::DbError::Sqlx)?;
        let ip_address: Option<String> = row.try_get("ip_address").ok();
        let details: serde_json::Value = row
            .try_get("details")
            .map_err(crate::error::DbError::Sqlx)?;

        let formatted_time = timestamp_dt.format("%d %b %Y %H:%M:%S UTC").to_string();

        let display_user = match (user_name, user_email) {
            (Some(n), _) => n,
            (None, Some(e)) => e,
            _ => "System".to_string(),
        };

        let ip = ip_address.unwrap_or_else(|| "Internal".to_string());

        let target = match (resource, resource_id) {
            (Some(r), Some(ri)) => {
                if ri.is_empty() {
                    r
                } else {
                    format!("{}: {}", r, ri)
                }
            }
            (Some(r), None) => r,
            _ => "System".to_string(),
        };

        let display_status = match status.as_str() {
            "SUCCESS" => "Success",
            "FAILED" => "Denied",
            "BLOCKED" => "Denied",
            "DENIED" => "Denied",
            "WARNING" => "Warning",
            _ => "Success",
        };

        let avatar = if display_user == "System" {
            "SYS".to_string()
        } else {
            display_user
                .split_whitespace()
                .filter_map(|w| w.chars().next())
                .collect::<String>()
                .to_uppercase()
        };
        let avatar = if avatar.is_empty() {
            "U".to_string()
        } else {
            avatar
        };

        let payload = serde_json::to_string_pretty(&details).unwrap_or_default();

        logs.push(AuditLogResponseItem {
            id,
            timestamp: formatted_time,
            user: display_user,
            ip,
            action,
            target,
            status: display_status.to_string(),
            avatar,
            payload,
        });
    }

    Ok(Json(PaginatedAuditLogsResponse { logs, total }))
}

fn build_where_clauses(
    builder: &mut sqlx::QueryBuilder<'_, sqlx::Postgres>,
    query: &AuditLogsQuery,
) {
    let mut has_where = false;

    // Search filter
    if let Some(ref search) = query.search {
        let clean_search = search.trim();
        if !clean_search.is_empty() {
            builder.push(" WHERE (u.name ILIKE ");
            builder.push_bind(format!("%{}%", clean_search));
            builder.push(" OR a.resource ILIKE ");
            builder.push_bind(format!("%{}%", clean_search));
            builder.push(" OR a.action ILIKE ");
            builder.push_bind(format!("%{}%", clean_search));
            builder.push(")");
            has_where = true;
        }
    }

    // Action filter
    if let Some(ref action) = query.action {
        let clean_action = action.trim();
        if clean_action != "All Actions" && !clean_action.is_empty() {
            if has_where {
                builder.push(" AND a.action = ");
            } else {
                builder.push(" WHERE a.action = ");
                has_where = true;
            }
            builder.push_bind(clean_action.to_string());
        }
    }

    // Status filter
    if let Some(ref status) = query.status {
        let clean_status = status.trim();
        if clean_status != "All Statuses" && !clean_status.is_empty() {
            let db_statuses = match clean_status {
                "Success" => vec!["SUCCESS"],
                "Denied" => vec!["FAILED", "BLOCKED", "DENIED"],
                "Warning" => vec!["WARNING"],
                _ => vec![],
            };
            if !db_statuses.is_empty() {
                if has_where {
                    builder.push(" AND a.status IN (");
                } else {
                    builder.push(" WHERE a.status IN (");
                }
                let mut separated = builder.separated(", ");
                for db_s in db_statuses {
                    separated.push_bind(db_s.to_string());
                }
                builder.push(")");
            }
        }
    }
}
