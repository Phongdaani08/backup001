pub mod login;
pub mod logout;
pub mod register;
pub mod password;
pub mod seed;

pub use login::{login_user, get_session_details};
pub use logout::logout_user;
pub use register::register_user;
pub use password::{request_forgot_password, execute_reset_password};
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
