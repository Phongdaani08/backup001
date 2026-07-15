pub mod audit;
pub mod cookie;
pub mod dto;
pub mod extractor;
pub mod handler;
pub mod model;
pub mod password;
pub mod rate_limit;
pub mod repository;
pub mod service;
pub mod session;

pub use audit::list_audit_logs;
pub use extractor::CurrentUser;
pub use handler::{forgot_password, login, logout, register, reset_password, session};

// Shared secret key helper used by sibling sub-modules
pub(crate) fn get_secret_key() -> String {
    std::env::var("SESSION_SECRET")
        .unwrap_or_else(|_| "default-session-secret-must-be-32-chars-long".to_string())
}
