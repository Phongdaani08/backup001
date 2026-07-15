use crate::api::auth::audit::log_audit;
use crate::api::auth::password::hash_password;
use crate::api::auth::repository;
use sqlx::PgPool;

pub async fn register_user(
    pool: &PgPool,
    email: &str,
    password: &str,
    name: &str,
    ip: Option<&str>,
    ua: Option<&str>,
) -> Result<(), String> {
    let password_hash = hash_password(password)?;
    let user_id = repository::create_user_transaction(pool, email, &password_hash, name).await?;

    log_audit(
        pool,
        Some(user_id),
        "USER_REGISTER",
        Some("users"),
        Some(&user_id.to_string()),
        "SUCCESS",
        ip,
        ua,
        serde_json::json!({ "email": email }),
    )
    .await;

    Ok(())
}
