use crate::db::session_store::SessionStore;

// Checks the rate limit. Returns (count, is_blocked, remaining_seconds)
pub async fn check_rate_limit(
    store: &SessionStore,
    key: &str,
    max_requests: u32,
    window_seconds: i64,
) -> (u32, bool, i64) {
    store
        .check_rate_limit(key, max_requests, window_seconds)
        .await
}
