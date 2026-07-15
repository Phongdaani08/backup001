use super::{model::SessionUser, service::get_session_details};
use crate::AppState;
use async_trait::async_trait;
use axum::{
    extract::FromRequestParts,
    http::{header, request::Parts, StatusCode},
};
use uuid::Uuid;

/// The authenticated caller, resolved from the `genbi_session` cookie (or a
/// `Bearer` header, for API clients) and validated against Redis the same
/// way `GET /api/auth/session` does — this is what everything under
/// `/api/conversations` should extract instead of trusting a client-supplied
/// `user_id`.
#[derive(Debug, Clone)]
pub struct CurrentUser {
    pub id: Uuid,
    pub email: String,
    pub name: String,
    pub roles: Vec<String>,
}

impl From<SessionUser> for CurrentUser {
    fn from(u: SessionUser) -> Self {
        Self {
            id: u.id,
            email: u.email,
            name: u.name,
            roles: u.roles,
        }
    }
}
#[async_trait]
impl FromRequestParts<AppState> for CurrentUser {
    type Rejection = (StatusCode, &'static str);

    async fn from_request_parts(
        parts: &mut Parts,
        state: &AppState,
    ) -> Result<Self, Self::Rejection> {
        let mut jwt_token = String::new();

        if let Some(auth_val) = parts
            .headers
            .get(header::AUTHORIZATION)
            .and_then(|h| h.to_str().ok())
        {
            if let Some(rest) = auth_val.strip_prefix("Bearer ") {
                jwt_token = rest.to_string();
            }
        }

        if jwt_token.is_empty() {
            if let Some(cookie_val) = parts
                .headers
                .get(header::COOKIE)
                .and_then(|h| h.to_str().ok())
            {
                if let Some(start) = cookie_val.find("genbi_session=") {
                    let cookie_sub = &cookie_val[start + "genbi_session=".len()..];
                    let end = cookie_sub.find(';').unwrap_or(cookie_sub.len());
                    jwt_token = cookie_sub[..end].to_string();
                }
            }
        }

        if jwt_token.is_empty() {
            return Err((StatusCode::UNAUTHORIZED, "missing session"));
        }

        // NOTE: unlike the /api/auth/session handler, this extractor doesn't
        // have a place to attach a refreshed cookie to the response, so a
        // session nearing expiry will still authenticate here but won't be
        // silently extended. That's fine for now: the client still hits
        // /api/auth/session on its own refresh cadence.
        let (user, _refreshed_cookie) =
            get_session_details(&state.app_pool, &state.session_store, &jwt_token)
                .await
                .ok_or((StatusCode::UNAUTHORIZED, "invalid or expired session"))?;

        Ok(user.into())
    }
}
