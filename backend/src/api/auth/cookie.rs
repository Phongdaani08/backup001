pub fn build_session_cookie(token: &str, max_age_seconds: usize) -> String {
    let is_prod = std::env::var("APP_ENV").unwrap_or_default() == "production";
    let secure_flag = if is_prod { "; Secure" } else { "" };
    format!(
        "genbi_session={}; Path=/; HttpOnly; SameSite=Lax; Max-Age={}{}",
        token, max_age_seconds, secure_flag
    )
}

pub fn build_clear_cookie() -> String {
    "genbi_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0".to_string()
}
