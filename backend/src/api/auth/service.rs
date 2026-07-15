use super::audit::log_audit;
use super::cookie::{build_clear_cookie, build_session_cookie};
use super::model::{Claims, SessionData, SessionUser};
use super::password::{hash_password, hash_token, verify_password};
use super::rate_limit::check_rate_limit;
use super::repository;
use super::session::{create_jwt_token, decode_jwt_token};
use crate::db::session_store::SessionStore;
use chrono::{DateTime, Duration, Utc};
use sqlx::PgPool;
use uuid::Uuid;

const MAX_FAILED_ATTEMPTS: i32 = 5;
const LOCKOUT_DURATION_MINS: i64 = 15;
pub const SESSION_TTL_SECONDS: usize = 1800;

pub enum LoginError {
    RateLimited(i64),
    InvalidCredentials,
    Locked(i64),
    Disabled,
    Database(String),
}

pub enum ForgotPasswordError {
    RateLimited(i64),
    Database(String),
}

pub enum ResetPasswordError {
    InvalidToken,
    Database(String),
}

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

pub async fn login_user(
    pool: &PgPool,
    session_store: &SessionStore,
    email: &str,
    password: &str,
    ip: Option<&str>,
    ua: Option<&str>,
) -> Result<(SessionUser, String), LoginError> {
    let rate_limit_key = format!("login:{}", email);

    // 1. Rate Limiting
    let (_, is_blocked, remaining) = check_rate_limit(session_store, &rate_limit_key, 5, 60).await;
    if is_blocked {
        log_audit(
            pool,
            None,
            "SECURITY_BREACH_RATE_LIMIT",
            None,
            None,
            "BLOCKED",
            ip,
            ua,
            serde_json::json!({ "email": email, "block_duration": remaining }),
        )
        .await;
        return Err(LoginError::RateLimited(remaining));
    }

    // 2. Fetch User
    let user = match repository::find_user_for_auth(pool, email).await {
        Ok(Some(u)) => u,
        Ok(None) => {
            log_audit(
                pool,
                None,
                "USER_LOGIN_FAILED",
                None,
                None,
                "FAILED",
                ip,
                ua,
                serde_json::json!({ "email": email, "reason": "user_not_found" }),
            )
            .await;
            return Err(LoginError::InvalidCredentials);
        }
        Err(e) => return Err(LoginError::Database(e.to_string())),
    };

    // 3. Lockout Check
    if let Some(lockout_until) = user.lockout_until {
        if lockout_until > Utc::now() {
            let remaining_lockout = (lockout_until - Utc::now()).num_minutes();
            log_audit(
                pool,
                Some(user.id),
                "USER_LOGIN_LOCKOUT",
                Some("users"),
                Some(&user.id.to_string()),
                "BLOCKED",
                ip,
                ua,
                serde_json::json!({ "email": email, "remaining_minutes": remaining_lockout }),
            )
            .await;
            return Err(LoginError::Locked(remaining_lockout));
        }
    }

    // 4. Active Check
    if !user.is_active {
        log_audit(
            pool,
            Some(user.id),
            "USER_LOGIN_DISABLED",
            Some("users"),
            Some(&user.id.to_string()),
            "BLOCKED",
            ip,
            ua,
            serde_json::json!({ "email": email }),
        )
        .await;
        return Err(LoginError::Disabled);
    }

    // 5. Verify Password
    let is_valid = user
        .password_hash
        .as_deref()
        .map(|h| verify_password(password, h))
        .unwrap_or(false);
    if !is_valid {
        let attempts = user.failed_login_attempts + 1;
        let mut lockout_until_update: Option<DateTime<Utc>> = None;
        if attempts >= MAX_FAILED_ATTEMPTS {
            lockout_until_update = Some(Utc::now() + Duration::minutes(LOCKOUT_DURATION_MINS));
        }

        let _ = repository::update_lockout_attempts(pool, user.id, attempts, lockout_until_update)
            .await;

        log_audit(
            pool,
            Some(user.id),
            "USER_LOGIN_FAILED",
            Some("users"),
            Some(&user.id.to_string()),
            "FAILED",
            ip,
            ua,
            serde_json::json!({ "email": email, "reason": "incorrect_password", "failed_attempts": attempts }),
        )
        .await;

        return Err(LoginError::InvalidCredentials);
    }

    // 6. Reset Lockout
    let _ = repository::reset_lockout_attempts(pool, user.id).await;

    // 7. Get Roles and Permissions
    let role_perms = repository::get_user_roles_and_permissions(pool, user.id)
        .await
        .unwrap_or_default();

    let mut roles: Vec<String> = role_perms.iter().map(|r| r.role_name.clone()).collect();
    roles.sort();
    roles.dedup();
    if roles.is_empty() {
        roles.push("viewer".to_string());
    }

    let mut permissions: Vec<String> = role_perms
        .iter()
        .filter_map(|r| r.permission_code.clone())
        .collect();
    permissions.sort();
    permissions.dedup();

    // 8. Create Session ID and Expiry
    let session_token = Uuid::new_v4().to_string();
    let expires_at = Utc::now() + Duration::seconds(SESSION_TTL_SECONDS as i64);

    let _ = repository::create_database_session(pool, &session_token, user.id, expires_at, ip, ua)
        .await;

    // Create session user
    let session_user = SessionUser {
        id: user.id,
        email: user.email.clone(),
        name: user.name.clone(),
        roles: roles.clone(),
        permissions: permissions.clone(),
    };

    let session_data = SessionData {
        user: session_user.clone(),
        access_token: session_token.clone(),
        refresh_token: "refresh-token-placeholder".to_string(),
        id_token: "id-token-placeholder".to_string(),
        expires_at: expires_at.timestamp_millis(),
    };

    let session_json = serde_json::to_string(&session_data).unwrap();

    // Save session in Cache
    let _ = session_store
        .set_session(&session_token, &session_json, SESSION_TTL_SECONDS)
        .await;

    // Sign JWT cookie
    let claims = Claims {
        sub: user.id.to_string(),
        email: user.email.clone(),
        name: user.name.clone(),
        roles,
        permissions,
        exp: expires_at.timestamp() as usize,
        sid: session_token.clone(),
    };

    let jwt_token = create_jwt_token(&claims).map_err(|e| LoginError::Database(e))?;
    let cookie_header = build_session_cookie(&jwt_token, SESSION_TTL_SECONDS);

    // Audit login success
    log_audit(
        pool,
        Some(user.id),
        "USER_LOGIN",
        Some("users"),
        Some(&user.id.to_string()),
        "SUCCESS",
        ip,
        ua,
        serde_json::json!({ "provider": "credentials" }),
    )
    .await;

    Ok((session_user, cookie_header))
}

pub async fn logout_user(
    pool: &PgPool,
    session_store: &SessionStore,
    jwt_token: &str,
    ip: Option<&str>,
    ua: Option<&str>,
) -> String {
    if let Ok(claims) = decode_jwt_token(jwt_token) {
        let sid = claims.sid;
        let user_id = Uuid::parse_str(&claims.sub).ok();

        let _ = session_store.delete_session(&sid).await;
        let _ = repository::revoke_database_session(pool, &sid).await;

        if let Some(uid) = user_id {
            log_audit(
                pool,
                Some(uid),
                "USER_LOGOUT",
                Some("sessions"),
                None,
                "SUCCESS",
                ip,
                ua,
                serde_json::json!({}),
            )
            .await;
        }
    }

    build_clear_cookie()
}

pub async fn get_session_details(
    pool: &PgPool,
    session_store: &SessionStore,
    jwt_token: &str,
) -> Option<(SessionUser, Option<String>)> {
    let claims = decode_jwt_token(jwt_token).ok()?;
    let sid = claims.sid.clone();

    // Check revocation
    let session_json = session_store.get_session(&sid).await?;
    let mut session_data = serde_json::from_str::<SessionData>(&session_json).ok()?;

    let now_ms = Utc::now().timestamp_millis();
    if session_data.expires_at - now_ms < 300_000 {
        // Extend session
        let new_expiry = Utc::now() + Duration::seconds(SESSION_TTL_SECONDS as i64);
        session_data.expires_at = new_expiry.timestamp_millis();
        let new_json = serde_json::to_string(&session_data).unwrap();

        let _ = session_store
            .set_session(&sid, &new_json, SESSION_TTL_SECONDS)
            .await;
        let _ = repository::update_database_session_expiry(pool, new_expiry, &sid).await;

        let new_claims = Claims {
            exp: new_expiry.timestamp() as usize,
            ..claims
        };

        if let Ok(new_jwt) = create_jwt_token(&new_claims) {
            let cookie_header = build_session_cookie(&new_jwt, SESSION_TTL_SECONDS);
            return Some((session_data.user, Some(cookie_header)));
        }
    }

    Some((session_data.user, None))
}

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

pub async fn seed_default_users(pool: &sqlx::PgPool) -> Result<(), anyhow::Error> {
    // 1. Seed Admin
    let admin_email = "admin@company.com";
    let admin_exists = sqlx::query!("SELECT id FROM users WHERE email = $1", admin_email)
        .fetch_optional(pool)
        .await?;

    if admin_exists.is_none() {
        tracing::info!("Seeding default admin user: {}", admin_email);
        let password_hash = hash_password("command-center").map_err(|e| anyhow::anyhow!(e))?;

        let mut tx = pool.begin().await?;

        let user_id = sqlx::query!(
            "INSERT INTO users (email, password_hash, name) VALUES ($1, $2, $3) RETURNING id",
            admin_email,
            password_hash,
            "admin"
        )
        .fetch_one(&mut *tx)
        .await?
        .id;

        // Insert or select default workspace
        let workspace_id = match sqlx::query!(
            "INSERT INTO workspaces (name, slug, created_by) VALUES ($1, $2, $3) ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name RETURNING id",
            "Default Workspace",
            "default",
            user_id
        )
        .fetch_one(&mut *tx)
        .await {
            Ok(row) => row.id,
            Err(_) => {
                sqlx::query!("SELECT id FROM workspaces WHERE slug = 'default'")
                    .fetch_one(&mut *tx)
                    .await?
                    .id
            }
        };

        // Fetch Admin role
        let role_id = sqlx::query!("SELECT id FROM roles WHERE name = 'admin' LIMIT 1")
            .fetch_one(&mut *tx)
            .await?
            .id;

        // Map role
        sqlx::query!(
            "INSERT INTO user_workspaces (user_id, workspace_id, role_id) VALUES ($1, $2, $3) ON CONFLICT (user_id, workspace_id) DO NOTHING",
            user_id,
            workspace_id,
            role_id
        )
        .execute(&mut *tx)
        .await?;

        tx.commit().await?;
    }

    // 2. Seed Regular User
    let user_email = "user@company.com";
    let user_exists = sqlx::query!("SELECT id FROM users WHERE email = $1", user_email)
        .fetch_optional(pool)
        .await?;

    if user_exists.is_none() {
        tracing::info!("Seeding default regular user: {}", user_email);
        let password_hash = hash_password("command-center").map_err(|e| anyhow::anyhow!(e))?;

        let mut tx = pool.begin().await?;

        let user_id = sqlx::query!(
            "INSERT INTO users (email, password_hash, name) VALUES ($1, $2, $3) RETURNING id",
            user_email,
            password_hash,
            "user"
        )
        .fetch_one(&mut *tx)
        .await?
        .id;

        let workspace_id = sqlx::query!("SELECT id FROM workspaces WHERE slug = 'default'")
            .fetch_one(&mut *tx)
            .await?
            .id;

        // Fetch Viewer role
        let role_id = sqlx::query!("SELECT id FROM roles WHERE name = 'viewer' LIMIT 1")
            .fetch_one(&mut *tx)
            .await?
            .id;

        // Map role
        sqlx::query!(
            "INSERT INTO user_workspaces (user_id, workspace_id, role_id) VALUES ($1, $2, $3) ON CONFLICT (user_id, workspace_id) DO NOTHING",
            user_id,
            workspace_id,
            role_id
        )
        .execute(&mut *tx)
        .await?;

        tx.commit().await?;
    }

    Ok(())
}
