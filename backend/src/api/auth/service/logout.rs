use crate::db::session_store::SessionStore;
use crate::api::auth::audit::log_audit;
use crate::api::auth::cookie::build_clear_cookie;
use crate::api::auth::repository;
use crate::api::auth::session::decode_jwt_token;
use sqlx::PgPool;
use uuid::Uuid;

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
