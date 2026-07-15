use super::{ForgotPasswordError, ResetPasswordError};
use crate::db::session_store::SessionStore;
use crate::api::auth::audit::log_audit;
use crate::api::auth::password::{hash_password, hash_token};
use crate::api::auth::rate_limit::check_rate_limit;
use crate::api::auth::repository;
use chrono::{Duration, Utc};
use sqlx::PgPool;
use uuid::Uuid;

pub async fn request_forgot_password(
    pool: &PgPool,
    session_store: &SessionStore,
    email: &str,
    ip: Option<&str>,
    ua: Option<&str>,
) -> Result<Option<String>, ForgotPasswordError> {
    let rate_key = format!("forgot:{}", email);

    // 1. Rate limit
    let (_, is_blocked, remaining) = check_rate_limit(session_store, &rate_key, 3, 600).await;
    if is_blocked {
        return Err(ForgotPasswordError::RateLimited(remaining));
    }

    // 2. Query user email
    let user_id = match repository::find_user_by_email(pool, email).await {
        Ok(Some(uid)) => uid,
        Ok(None) => return Ok(None),
        Err(e) => return Err(ForgotPasswordError::Database(e.to_string())),
    };

    // 3. Generate token
    let raw_token = Uuid::new_v4().to_string();
    let hashed = hash_token(&raw_token);
    let expiry = Utc::now() + Duration::minutes(15);

    // 4. Save token to Database
    if let Err(e) =
        repository::create_reset_token(pool, &hashed, email, expiry, ip, ua, user_id).await
    {
        return Err(ForgotPasswordError::Database(e.to_string()));
    }

    // 5. Cleanup expired tokens
    let pool_clone = pool.clone();
    tokio::spawn(async move {
        repository::cleanup_expired_reset_tokens(&pool_clone).await;
    });

    log_audit(
        pool,
        Some(user_id),
        "USER_PASSWORD_RESET_REQUEST",
        Some("password_reset_tokens"),
        None,
        "SUCCESS",
        ip,
        ua,
        serde_json::json!({ "email": email }),
    )
    .await;

    Ok(Some(raw_token))
}

pub async fn execute_reset_password(
    pool: &PgPool,
    token: &str,
    new_password: &str,
    ip: Option<&str>,
    ua: Option<&str>,
) -> Result<(), ResetPasswordError> {
    let hashed_token = hash_token(token);
    let mut tx = repository::begin_transaction(pool)
        .await
        .map_err(|e| ResetPasswordError::Database(e.to_string()))?;

    let token_row = match repository::find_reset_token(&mut tx, &hashed_token).await {
        Ok(Some(row)) => row,
        _ => {
            let _ = tx.rollback().await;
            return Err(ResetPasswordError::InvalidToken);
        }
    };

    if token_row.expires_at < Utc::now() || token_row.used_at.is_some() {
        let _ = tx.rollback().await;
        return Err(ResetPasswordError::InvalidToken);
    }

    let password_hash = hash_password(new_password).map_err(|e| ResetPasswordError::Database(e))?;

    if let Err(e) =
        repository::update_user_password(&mut tx, &token_row.email, &password_hash).await
    {
        let _ = tx.rollback().await;
        return Err(ResetPasswordError::Database(e.to_string()));
    }

    if let Err(e) = repository::mark_reset_token_used(&mut tx, &hashed_token).await {
        let _ = tx.rollback().await;
        return Err(ResetPasswordError::Database(e.to_string()));
    }

    if let Err(e) = tx.commit().await {
        return Err(ResetPasswordError::Database(e.to_string()));
    }

    log_audit(
        pool,
        token_row.created_by,
        "USER_PASSWORD_RESET",
        Some("users"),
        token_row.created_by.map(|u| u.to_string()).as_deref(),
        "SUCCESS",
        ip,
        ua,
        serde_json::json!({ "email": token_row.email }),
    )
    .await;

    Ok(())
}
