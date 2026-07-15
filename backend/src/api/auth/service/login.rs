use super::{LoginError, SESSION_TTL_SECONDS};
use crate::db::session_store::SessionStore;
use crate::api::auth::audit::log_audit;
use crate::api::auth::cookie::build_session_cookie;
use crate::api::auth::model::{Claims, SessionData, SessionUser};
use crate::api::auth::password::verify_password;
use crate::api::auth::rate_limit::check_rate_limit;
use crate::api::auth::repository;
use crate::api::auth::session::{create_jwt_token, decode_jwt_token};
use chrono::{DateTime, Duration, Utc};
use sqlx::PgPool;
use uuid::Uuid;

const MAX_FAILED_ATTEMPTS: i32 = 5;
const LOCKOUT_DURATION_MINS: i64 = 15;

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
