pub mod model;
pub mod dto;
pub mod password;
pub mod cookie;
pub mod rate_limit;
pub mod audit;
pub mod repository;
pub mod session;
pub mod service;
pub mod handler;

pub use handler::{register, login, logout, session, forgot_password, reset_password};

// Shared secret key helper used by sibling sub-modules
pub(crate) fn get_secret_key() -> String {
    std::env::var("SESSION_SECRET").unwrap_or_else(|_| "default-session-secret-must-be-32-chars-long".to_string())
}
