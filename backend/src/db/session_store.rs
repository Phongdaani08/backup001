use chrono::{Duration, Utc};
use dashmap::DashMap;
use std::sync::Arc;
use tracing::warn;

#[derive(Clone)]
pub struct InMemoryStore {
    // Map of session token -> (JSON session data, expiration Utc time)
    sessions: Arc<DashMap<String, (String, chrono::DateTime<Utc>)>>,
    // Map of IP/Email -> (Request count, window reset Utc time)
    rate_limits: Arc<DashMap<String, (u32, chrono::DateTime<Utc>)>>,
}

impl InMemoryStore {
    pub fn new() -> Self {
        Self {
            sessions: Arc::new(DashMap::new()),
            rate_limits: Arc::new(DashMap::new()),
        }
    }
}

pub enum SessionBackend {
    Redis(redis::Client),
    InMemory(InMemoryStore),
}

#[derive(Clone)]
pub struct SessionStore {
    backend: Arc<SessionBackend>,
}

impl SessionStore {
    pub async fn new(redis_url: &str) -> Self {
        match redis::Client::open(redis_url) {
            Ok(client) => {
                // Test connection
                match client.get_async_connection().await {
                    Ok(_) => {
                        tracing::info!("Successfully connected to Redis at {}", redis_url);
                        return Self {
                            backend: Arc::new(SessionBackend::Redis(client)),
                        };
                    }
                    Err(e) => {
                        warn!("Failed to establish connection to Redis: {}. Falling back to InMemoryStore.", e);
                    }
                }
            }
            Err(e) => {
                warn!(
                    "Invalid Redis URL {}: {}. Falling back to InMemoryStore.",
                    redis_url, e
                );
            }
        }

        tracing::info!("Initialized InMemory SessionStore fallback.");
        Self {
            backend: Arc::new(SessionBackend::InMemory(InMemoryStore::new())),
        }
    }

    pub async fn get_session(&self, token: &str) -> Option<String> {
        match &*self.backend {
            SessionBackend::Redis(client) => {
                if let Ok(mut conn) = client.get_async_connection().await {
                    use redis::AsyncCommands;
                    let key = format!("session:{}", token);
                    if let Ok(val) = conn.get::<_, Option<String>>(&key).await {
                        return val;
                    }
                }
                None
            }
            SessionBackend::InMemory(store) => {
                if let Some(entry) = store.sessions.get(token) {
                    let (val, expires_at) = entry.value();
                    if *expires_at > Utc::now() {
                        return Some(val.clone());
                    } else {
                        // Clean up expired session
                        drop(entry);
                        store.sessions.remove(token);
                    }
                }
                None
            }
        }
    }

    pub async fn set_session(
        &self,
        token: &str,
        session_json: &str,
        ttl_seconds: usize,
    ) -> Result<(), String> {
        match &*self.backend {
            SessionBackend::Redis(client) => {
                if let Ok(mut conn) = client.get_async_connection().await {
                    use redis::AsyncCommands;
                    let key = format!("session:{}", token);
                    if let Err(e) = conn
                        .set_ex::<_, _, ()>(&key, session_json, ttl_seconds as u64)
                        .await
                    {
                        return Err(e.to_string());
                    }
                    return Ok(());
                }
                Err("Redis connection unavailable".to_string())
            }
            SessionBackend::InMemory(store) => {
                let expires_at = Utc::now() + Duration::seconds(ttl_seconds as i64);
                store
                    .sessions
                    .insert(token.to_string(), (session_json.to_string(), expires_at));
                Ok(())
            }
        }
    }

    pub async fn delete_session(&self, token: &str) -> Result<(), String> {
        match &*self.backend {
            SessionBackend::Redis(client) => {
                if let Ok(mut conn) = client.get_async_connection().await {
                    use redis::AsyncCommands;
                    let key = format!("session:{}", token);
                    if let Err(e) = conn.del::<_, ()>(&key).await {
                        return Err(e.to_string());
                    }
                    return Ok(());
                }
                Err("Redis connection unavailable".to_string())
            }
            SessionBackend::InMemory(store) => {
                store.sessions.remove(token);
                Ok(())
            }
        }
    }

    // Rate limiting: returns (current_count, is_blocked, remaining_time_seconds)
    pub async fn check_rate_limit(
        &self,
        key: &str,
        max_requests: u32,
        window_seconds: i64,
    ) -> (u32, bool, i64) {
        let redis_key = format!("ratelimit:{}", key);
        match &*self.backend {
            SessionBackend::Redis(client) => {
                if let Ok(mut conn) = client.get_async_connection().await {
                    use redis::AsyncCommands;
                    let current: Option<u32> = conn.get(&redis_key).await.unwrap_or(None);
                    match current {
                        Some(val) => {
                            if val >= max_requests {
                                let ttl: i64 = conn.ttl(&redis_key).await.unwrap_or(0);
                                return (val, true, if ttl > 0 { ttl } else { window_seconds });
                            }
                            let _: Result<(), _> = conn.incr(&redis_key, 1).await;
                            (val + 1, false, 0)
                        }
                        None => {
                            let _: Result<(), _> =
                                conn.set_ex(&redis_key, 1, window_seconds as u64).await;
                            (1, false, 0)
                        }
                    }
                } else {
                    self.check_rate_limit_in_memory(key, max_requests, window_seconds)
                }
            }
            SessionBackend::InMemory(_) => {
                self.check_rate_limit_in_memory(key, max_requests, window_seconds)
            }
        }
    }

    fn check_rate_limit_in_memory(
        &self,
        key: &str,
        max_requests: u32,
        window_seconds: i64,
    ) -> (u32, bool, i64) {
        if let SessionBackend::InMemory(store) = &*self.backend {
            let now = Utc::now();
            if let Some(mut entry) = store.rate_limits.get_mut(key) {
                let (count, reset_time) = entry.value_mut();
                if now > *reset_time {
                    *count = 1;
                    *reset_time = now + Duration::seconds(window_seconds);
                    (1, false, 0)
                } else {
                    if *count >= max_requests {
                        let remaining = (*reset_time - now).num_seconds();
                        (*count, true, if remaining > 0 { remaining } else { 1 })
                    } else {
                        *count += 1;
                        (*count, false, 0)
                    }
                }
            } else {
                let reset_time = now + Duration::seconds(window_seconds);
                store.rate_limits.insert(key.to_string(), (1, reset_time));
                (1, false, 0)
            }
        } else {
            (1, false, 0)
        }
    }
}
