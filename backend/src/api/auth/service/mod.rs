pub mod login;
pub mod logout;
pub mod password;
pub mod register;
pub mod seed;

pub use login::{get_session_details, login_user};
pub use logout::logout_user;
pub use password::{execute_reset_password, request_forgot_password};
pub use register::register_user;
pub use seed::seed_default_users;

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
