use uuid::Uuid;
use sqlx::PgPool;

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
