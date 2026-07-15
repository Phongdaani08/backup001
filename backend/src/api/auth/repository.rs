use chrono::{DateTime, Utc};
use sqlx::{PgPool, Postgres, Transaction};
use uuid::Uuid;

pub struct UserAuthData {
    pub id: Uuid,
    pub email: String,
    pub password_hash: Option<String>,
    pub name: String,
    pub failed_login_attempts: i32,
    pub lockout_until: Option<DateTime<Utc>>,
    pub is_active: bool,
}

pub struct ResetTokenData {
    pub email: String,
    pub expires_at: DateTime<Utc>,
    pub used_at: Option<DateTime<Utc>>,
    pub created_by: Option<Uuid>,
}

pub struct RolePermissionRow {
    pub role_name: String,
    pub permission_code: Option<String>,
}

pub async fn find_user_by_email(pool: &PgPool, email: &str) -> Result<Option<Uuid>, sqlx::Error> {
    let row = sqlx::query!("SELECT id FROM users WHERE email = $1", email)
        .fetch_optional(pool)
        .await?;
    Ok(row.map(|r| r.id))
}

pub async fn find_user_for_auth(
    pool: &PgPool,
    email: &str,
) -> Result<Option<UserAuthData>, sqlx::Error> {
    let row = sqlx::query!(
        "SELECT id, email, password_hash, name, failed_login_attempts, lockout_until, is_active FROM users WHERE email = $1",
        email
    )
    .fetch_optional(pool)
    .await?;

    Ok(row.map(|r| UserAuthData {
        id: r.id,
        email: r.email,
        password_hash: Some(r.password_hash),
        name: r.name,
        failed_login_attempts: r.failed_login_attempts,
        lockout_until: r.lockout_until,
        is_active: r.is_active,
    }))
}

pub async fn update_lockout_attempts(
    pool: &PgPool,
    user_id: Uuid,
    attempts: i32,
    lockout_until: Option<DateTime<Utc>>,
) -> Result<(), sqlx::Error> {
    sqlx::query!(
        "UPDATE users SET failed_login_attempts = $1, lockout_until = $2 WHERE id = $3",
        attempts,
        lockout_until,
        user_id
    )
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn reset_lockout_attempts(pool: &PgPool, user_id: Uuid) -> Result<(), sqlx::Error> {
    sqlx::query!(
        "UPDATE users SET failed_login_attempts = 0, lockout_until = NULL WHERE id = $1",
        user_id
    )
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn get_user_roles_and_permissions(
    pool: &PgPool,
    user_id: Uuid,
) -> Result<Vec<RolePermissionRow>, sqlx::Error> {
    let rows = sqlx::query!(
        r#"
        SELECT r.name as role_name, p.code as "permission_code?"
        FROM user_workspaces uw
        JOIN roles r ON uw.role_id = r.id
        LEFT JOIN role_permissions rp ON r.id = rp.role_id
        LEFT JOIN permissions p ON rp.permission_id = p.id
        WHERE uw.user_id = $1
        "#,
        user_id
    )
    .fetch_all(pool)
    .await?;

    Ok(rows
        .into_iter()
        .map(|r| RolePermissionRow {
            role_name: r.role_name,
            permission_code: r.permission_code,
        })
        .collect())
}

pub async fn create_user_transaction(
    pool: &PgPool,
    email: &str,
    password_hash: &str,
    name: &str,
) -> Result<Uuid, String> {
    let mut tx = pool.begin().await.map_err(|e| e.to_string())?;

    // Create user
    let user_id = match sqlx::query!(
        "INSERT INTO users (email, password_hash, name) VALUES ($1, $2, $3) RETURNING id",
        email,
        password_hash,
        name
    )
    .fetch_one(&mut *tx)
    .await
    {
        Ok(row) => row.id,
        Err(e) => {
            let _ = tx.rollback().await;
            return Err(e.to_string());
        }
    };

    // Create workspace
    let workspace_slug = format!("default-{}", Uuid::new_v4().to_string()[..8].to_string());
    let workspace_id = match sqlx::query!(
        "INSERT INTO workspaces (name, slug, created_by) VALUES ($1, $2, $3) RETURNING id",
        "Default Workspace",
        workspace_slug,
        user_id
    )
    .fetch_one(&mut *tx)
    .await
    {
        Ok(row) => row.id,
        Err(e) => {
            let _ = tx.rollback().await;
            return Err(e.to_string());
        }
    };

    // Fetch owner role id
    let role_id = match sqlx::query!("SELECT id FROM roles WHERE name = 'owner' LIMIT 1")
        .fetch_optional(&mut *tx)
        .await
    {
        Ok(Some(row)) => row.id,
        _ => {
            let _ = tx.rollback().await;
            return Err("Default Owner role not found".to_string());
        }
    };

    // Map role in workspace
    if let Err(e) = sqlx::query!(
        "INSERT INTO user_workspaces (user_id, workspace_id, role_id) VALUES ($1, $2, $3)",
        user_id,
        workspace_id,
        role_id
    )
    .execute(&mut *tx)
    .await
    {
        let _ = tx.rollback().await;
        return Err(e.to_string());
    }

    tx.commit().await.map_err(|e| e.to_string())?;
    Ok(user_id)
}

pub async fn create_database_session(
    pool: &PgPool,
    session_token: &str,
    user_id: Uuid,
    expires_at: DateTime<Utc>,
    ip: Option<&str>,
    ua: Option<&str>,
) -> Result<(), sqlx::Error> {
    sqlx::query!(
        r#"
        INSERT INTO sessions (session_token, user_id, expires_at, ip_address, user_agent)
        VALUES ($1, $2, $3, $4, $5)
        "#,
        session_token,
        user_id,
        expires_at,
        ip,
        ua
    )
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn revoke_database_session(
    pool: &PgPool,
    session_token: &str,
) -> Result<(), sqlx::Error> {
    sqlx::query!(
        "UPDATE sessions SET revoked_at = NOW() WHERE session_token = $1",
        session_token
    )
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn update_database_session_expiry(
    pool: &PgPool,
    new_expiry: DateTime<Utc>,
    session_token: &str,
) -> Result<(), sqlx::Error> {
    sqlx::query!(
        "UPDATE sessions SET expires_at = $1, last_activity = NOW() WHERE session_token = $2",
        new_expiry,
        session_token
    )
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn create_reset_token(
    pool: &PgPool,
    token_hash: &str,
    email: &str,
    expires_at: DateTime<Utc>,
    ip: Option<&str>,
    ua: Option<&str>,
    user_id: Uuid,
) -> Result<(), sqlx::Error> {
    sqlx::query!(
        r#"
        INSERT INTO password_reset_tokens (token_hash, email, expires_at, requested_ip, requested_user_agent, created_by)
        VALUES ($1, $2, $3, $4, $5, $6)
        "#,
        token_hash,
        email,
        expires_at,
        ip,
        ua,
        user_id
    )
    .execute(pool)
    .await?;
    Ok(())
}

pub async fn cleanup_expired_reset_tokens(pool: &PgPool) {
    let _ = sqlx::query!("DELETE FROM password_reset_tokens WHERE expires_at < NOW()")
        .execute(pool)
        .await;
}

pub async fn begin_transaction(
    pool: &PgPool,
) -> Result<Transaction<'static, Postgres>, sqlx::Error> {
    pool.begin().await
}

pub async fn find_reset_token(
    tx: &mut Transaction<'_, Postgres>,
    token_hash: &str,
) -> Result<Option<ResetTokenData>, sqlx::Error> {
    let row = sqlx::query!(
        "SELECT email, expires_at, used_at, created_by FROM password_reset_tokens WHERE token_hash = $1",
        token_hash
    )
    .fetch_optional(&mut **tx)
    .await?;

    Ok(row.map(|r| ResetTokenData {
        email: r.email,
        expires_at: r.expires_at,
        used_at: r.used_at,
        created_by: r.created_by,
    }))
}

pub async fn update_user_password(
    tx: &mut Transaction<'_, Postgres>,
    email: &str,
    password_hash: &str,
) -> Result<(), sqlx::Error> {
    sqlx::query!(
        "UPDATE users SET password_hash = $1, failed_login_attempts = 0, lockout_until = NULL, updated_at = NOW() WHERE email = $2",
        password_hash,
        email
    )
    .execute(&mut **tx)
    .await?;
    Ok(())
}

pub async fn mark_reset_token_used(
    tx: &mut Transaction<'_, Postgres>,
    token_hash: &str,
) -> Result<(), sqlx::Error> {
    sqlx::query!(
        "UPDATE password_reset_tokens SET used_at = NOW() WHERE token_hash = $1",
        token_hash
    )
    .execute(&mut **tx)
    .await?;
    Ok(())
}
