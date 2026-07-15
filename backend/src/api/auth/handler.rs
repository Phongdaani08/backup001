use super::dto::{
    AuthResponse, ForgotPasswordRequest, LoginRequest, RegisterRequest, ResetPasswordRequest,
    SessionCheckResponse,
};
use super::service::{self, ForgotPasswordError, LoginError, ResetPasswordError};
use crate::AppState;
use axum::{
    extract::{ConnectInfo, State},
    http::{header, HeaderMap, StatusCode},
    response::{IntoResponse, Response},
    Json,
};
use std::net::SocketAddr;
use validator::Validate;

fn get_client_info(
    headers: &HeaderMap,
    addr: Option<SocketAddr>,
) -> (Option<String>, Option<String>) {
    let ip = headers
        .get("x-forwarded-for")
        .and_then(|h| h.to_str().ok())
        .map(|s| s.split(',').next().unwrap_or("").trim().to_string())
        .or_else(|| {
            headers
                .get("x-real-ip")
                .and_then(|h| h.to_str().ok())
                .map(|s| s.to_string())
        })
        .or_else(|| addr.map(|a| a.ip().to_string()));

    let ua = headers
        .get("user-agent")
        .and_then(|h| h.to_str().ok())
        .map(|s| s.to_string());

    (ip, ua)
}

pub async fn register(
    State(state): State<AppState>,
    ConnectInfo(addr): ConnectInfo<SocketAddr>,
    headers: HeaderMap,
    Json(payload): Json<RegisterRequest>,
) -> impl IntoResponse {
    let (ip, ua) = get_client_info(&headers, Some(addr));
    if let Err(e) = payload.validate() {
        return (
            StatusCode::BAD_REQUEST,
            Json(AuthResponse {
                ok: false,
                message: format!("Validation error: {}", e),
            }),
        )
            .into_response();
    }

    match service::register_user(
        &state.app_pool,
        &payload.email,
        &payload.password,
        &payload.name,
        ip.as_deref(),
        ua.as_deref(),
    )
    .await
    {
        Ok(_) => (
            StatusCode::CREATED,
            Json(AuthResponse {
                ok: true,
                message: "User registered successfully".to_string(),
            }),
        )
            .into_response(),
        Err(e) => (
            StatusCode::INTERNAL_SERVER_ERROR,
            Json(AuthResponse {
                ok: false,
                message: e,
            }),
        )
            .into_response(),
    }
}

pub async fn login(
    State(state): State<AppState>,
    ConnectInfo(addr): ConnectInfo<SocketAddr>,
    headers: HeaderMap,
    Json(payload): Json<LoginRequest>,
) -> impl IntoResponse {
    let (ip, ua) = get_client_info(&headers, Some(addr));

    match service::login_user(
        &state.app_pool,
        &state.session_store,
        &payload.email,
        &payload.password,
        ip.as_deref(),
        ua.as_deref(),
    )
    .await
    {
        Ok((user, cookie_header)) => {
            let body_str = serde_json::to_string(&serde_json::json!({
                "ok": true,
                "user": user
            }))
            .unwrap();

            let response = Response::builder()
                .header(header::SET_COOKIE, &cookie_header)
                .header(header::CONTENT_TYPE, "application/json")
                .body(axum::body::Body::from(body_str))
                .unwrap();

            response.into_response()
        }
        Err(e) => match e {
            LoginError::RateLimited(remaining) => (
                StatusCode::TOO_MANY_REQUESTS,
                Json(AuthResponse {
                    ok: false,
                    message: format!("Too many login attempts. Please try again in {} seconds.", remaining),
                }),
            )
                .into_response(),
            LoginError::InvalidCredentials => (
                StatusCode::UNAUTHORIZED,
                Json(AuthResponse {
                    ok: false,
                    message: "Invalid email or password".to_string(),
                }),
            )
                .into_response(),
            LoginError::Locked(minutes) => (
                StatusCode::FORBIDDEN,
                Json(AuthResponse {
                    ok: false,
                    message: format!("Account is temporarily locked due to too many failed attempts. Try again in {} minutes.", minutes + 1),
                }),
            )
                .into_response(),
            LoginError::Disabled => (
                StatusCode::FORBIDDEN,
                Json(AuthResponse {
                    ok: false,
                    message: "Account has been disabled. Please contact admin.".to_string(),
                }),
            )
                .into_response(),
            LoginError::Database(err) => (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(AuthResponse {
                    ok: false,
                    message: format!("Database error: {}", err),
                }),
            )
                .into_response(),
        },
    }
}

pub async fn logout(
    State(state): State<AppState>,
    ConnectInfo(addr): ConnectInfo<SocketAddr>,
    headers: HeaderMap,
) -> impl IntoResponse {
    let (ip, ua) = get_client_info(&headers, Some(addr));
    let mut jwt_token = String::new();

    if let Some(cookie_val) = headers.get(header::COOKIE).and_then(|h| h.to_str().ok()) {
        if let Some(start) = cookie_val.find("genbi_session=") {
            let cookie_sub = &cookie_val[start + 14..];
            let end = cookie_sub.find(';').unwrap_or(cookie_sub.len());
            jwt_token = cookie_sub[..end].to_string();
        }
    }

    let cookie_header = service::logout_user(
        &state.app_pool,
        &state.session_store,
        &jwt_token,
        ip.as_deref(),
        ua.as_deref(),
    )
    .await;

    let body_str = serde_json::to_string(&AuthResponse {
        ok: true,
        message: "Logged out successfully".to_string(),
    })
    .unwrap();

    let response = Response::builder()
        .header(header::SET_COOKIE, cookie_header)
        .header(header::CONTENT_TYPE, "application/json")
        .body(axum::body::Body::from(body_str))
        .unwrap();

    response.into_response()
}

pub async fn session(State(state): State<AppState>, headers: HeaderMap) -> impl IntoResponse {
    let mut jwt_token = String::new();

    if let Some(auth_val) = headers
        .get(header::AUTHORIZATION)
        .and_then(|h| h.to_str().ok())
    {
        if auth_val.starts_with("Bearer ") {
            jwt_token = auth_val[7..].to_string();
        }
    }

    if jwt_token.is_empty() {
        if let Some(cookie_val) = headers.get(header::COOKIE).and_then(|h| h.to_str().ok()) {
            if let Some(start) = cookie_val.find("genbi_session=") {
                let cookie_sub = &cookie_val[start + 14..];
                let end = cookie_sub.find(';').unwrap_or(cookie_sub.len());
                jwt_token = cookie_sub[..end].to_string();
            }
        }
    }

    if jwt_token.is_empty() {
        return (
            StatusCode::UNAUTHORIZED,
            Json(SessionCheckResponse {
                authenticated: false,
                user: None,
            }),
        )
            .into_response();
    }

    match service::get_session_details(&state.app_pool, &state.session_store, &jwt_token).await {
        Some((user, new_cookie)) => {
            let body_str = serde_json::to_string(&SessionCheckResponse {
                authenticated: true,
                user: Some(user),
            })
            .unwrap();

            let mut builder = Response::builder().header(header::CONTENT_TYPE, "application/json");

            if let Some(cookie) = new_cookie {
                builder = builder.header(header::SET_COOKIE, cookie);
            }

            let response = builder.body(axum::body::Body::from(body_str)).unwrap();
            response.into_response()
        }
        None => (
            StatusCode::UNAUTHORIZED,
            Json(SessionCheckResponse {
                authenticated: false,
                user: None,
            }),
        )
            .into_response(),
    }
}

pub async fn forgot_password(
    State(state): State<AppState>,
    ConnectInfo(addr): ConnectInfo<SocketAddr>,
    headers: HeaderMap,
    Json(payload): Json<ForgotPasswordRequest>,
) -> impl IntoResponse {
    let (ip, ua) = get_client_info(&headers, Some(addr));

    match service::request_forgot_password(
        &state.app_pool,
        &state.session_store,
        &payload.email,
        ip.as_deref(),
        ua.as_deref(),
    )
    .await
    {
        Ok(maybe_token) => match maybe_token {
            Some(token) => (
                StatusCode::OK,
                Json(serde_json::json!({
                    "ok": true,
                    "message": "If the email is registered, a password reset link has been generated.",
                    "token": token
                })),
            )
                .into_response(),
            None => (
                StatusCode::OK,
                Json(serde_json::json!({
                    "ok": true,
                    "message": "If the email is registered, a password reset link has been generated."
                })),
            )
                .into_response(),
        },
        Err(e) => match e {
            ForgotPasswordError::RateLimited(remaining) => (
                StatusCode::TOO_MANY_REQUESTS,
                Json(AuthResponse {
                    ok: false,
                    message: format!("Too many password reset requests. Please try again in {} seconds.", remaining),
                }),
            )
                .into_response(),
            ForgotPasswordError::Database(err) => (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(AuthResponse {
                    ok: false,
                    message: format!("Database error: {}", err),
                }),
            )
                .into_response(),
        },
    }
}

pub async fn reset_password(
    State(state): State<AppState>,
    ConnectInfo(addr): ConnectInfo<SocketAddr>,
    headers: HeaderMap,
    Json(payload): Json<ResetPasswordRequest>,
) -> impl IntoResponse {
    let (ip, ua) = get_client_info(&headers, Some(addr));
    if let Err(e) = payload.validate() {
        return (
            StatusCode::BAD_REQUEST,
            Json(AuthResponse {
                ok: false,
                message: format!("Validation error: {}", e),
            }),
        )
            .into_response();
    }

    match service::execute_reset_password(
        &state.app_pool,
        &payload.token,
        &payload.password,
        ip.as_deref(),
        ua.as_deref(),
    )
    .await
    {
        Ok(_) => (
            StatusCode::OK,
            Json(AuthResponse {
                ok: true,
                message: "Password reset successfully. You can now login with your new password."
                    .to_string(),
            }),
        )
            .into_response(),
        Err(e) => match e {
            ResetPasswordError::InvalidToken => (
                StatusCode::BAD_REQUEST,
                Json(AuthResponse {
                    ok: false,
                    message: "Invalid or expired password reset token".to_string(),
                }),
            )
                .into_response(),
            ResetPasswordError::Database(err) => (
                StatusCode::INTERNAL_SERVER_ERROR,
                Json(AuthResponse {
                    ok: false,
                    message: format!("Database error: {}", err),
                }),
            )
                .into_response(),
        },
    }
}
