mod agent;
mod api;
mod chat;
mod db;
mod error;
mod llm;
mod rag;

use std::sync::Arc;

use axum::{
    http::{header, HeaderValue, Method},
    routing::{get, post},
    Router,
};
use tokio::net::TcpListener;
use tower_http::{cors::CorsLayer, trace::TraceLayer};
use tracing_subscriber::{layer::SubscriberExt, util::SubscriberInitExt};

use crate::{
    agent::orchestrator::AgentOrchestrator, chat::store::ConversationStore,
    db::registry::DatabaseRegistry, llm::helix::HelixClient, llm::llama_cpp::LlamaCppClient,
    rag::vector_store::PgVectorStore,
};

#[derive(Clone)]
pub struct AppState {
    pub orchestrator: Arc<AgentOrchestrator>,
    pub db_registry: Arc<DatabaseRegistry>,
    pub conversation_store: Arc<ConversationStore>,
    pub app_pool: sqlx::PgPool,
    pub session_store: crate::db::session_store::SessionStore,
}

#[tokio::main]
async fn main() -> anyhow::Result<()> {
    dotenvy::dotenv().ok();

    tracing_subscriber::registry()
        .with(tracing_subscriber::EnvFilter::from_default_env())
        .with(tracing_subscriber::fmt::layer())
        .init();

    let config = AppConfig::from_env()?;

    // App-metadata pool: conversations, agent step logs, cached schemas,
    // and the pgvector RAG index. Kept entirely separate from the
    // user-registered target databases the agent queries.
    let app_pool = sqlx::postgres::PgPoolOptions::new()
        .max_connections(10)
        .connect(&config.app_database_url)
        .await?;
    sqlx::migrate!("./migrations").run(&app_pool).await?;
    crate::api::auth::service::seed_default_users(&app_pool).await?;

    let llm_client: Arc<dyn llm::LlmClient> = match config.llm_provider.as_str() {
        "helix" => Arc::new(HelixClient::new(
            config.helix_api_key.clone().ok_or_else(|| {
                anyhow::anyhow!("HELIX_API_KEY must be set when LLM_PROVIDER=helix")
            })?,
            config.helix_base_url.clone(),
            config.helix_chat_model.clone(),
            config.llama_embedding_url.clone(),
        )),
        _ => Arc::new(LlamaCppClient::new(
            config.llama_chat_url.clone(),
            config.llama_embedding_url.clone(),
        )),
    };

    let vector_store: Arc<dyn rag::vector_store::VectorStore> =
        Arc::new(PgVectorStore::new(app_pool.clone()));

    let db_registry = Arc::new(DatabaseRegistry::bootstrap(&app_pool).await?);

    // Reindex any database whose schema might have drifted since last boot.
    // Runs in the background so first requests aren't blocked on it.
    {
        let registry = db_registry.clone();
        let vs = vector_store.clone();
        let llm = llm_client.clone();
        tokio::spawn(async move {
            if let Err(e) = registry.reindex_all(vs, llm).await {
                tracing::error!(error = %e, "startup schema indexing failed");
            }
        });
    }

    let orchestrator = Arc::new(AgentOrchestrator {
        llm: llm_client,
        vector_store,
        db_registry: db_registry.clone(),
    });

    let conversation_store = Arc::new(ConversationStore::new(app_pool.clone()));

    let redis_url = std::env::var("REDIS_URL").unwrap_or_else(|_| "redis://127.0.0.1:6379".into());
    let session_store = crate::db::session_store::SessionStore::new(&redis_url).await;

    let state = AppState {
        orchestrator,
        db_registry,
        conversation_store,
        app_pool: app_pool.clone(),
        session_store,
    };

    // `credentials: 'include'` on the frontend means the browser sends the
    // session cookie cross-origin — that's only allowed with an exact
    // `Access-Control-Allow-Origin`, never a wildcard, so `permissive()`
    // (which is `*`) silently breaks every authenticated request.
    let cors = CorsLayer::new()
        .allow_origin(
            config
                .frontend_origin
                .parse::<HeaderValue>()
                .expect("FRONTEND_ORIGIN must be a valid origin, e.g. http://localhost:3000"),
        )
        .allow_credentials(true)
        .allow_methods([
            Method::GET,
            Method::POST,
            Method::PUT,
            Method::DELETE,
            Method::OPTIONS,
        ])
        .allow_headers([header::CONTENT_TYPE, header::AUTHORIZATION]);

    let app = Router::new()
        .route("/health", get(api::health::check))
        .route(
            "/api/databases",
            post(api::databases::register).get(api::databases::list),
        )
        .route("/api/databases/:id/reindex", post(api::databases::reindex))
        .route(
            "/api/conversations",
            post(api::chat::create_conversation).get(api::chat::list_conversations),
        )
        .route("/api/conversations/:id", get(api::chat::get_conversation))
        .route(
            "/api/conversations/:id/messages",
            post(api::chat::send_message),
        )
        .route("/api/auth/register", post(api::auth::register))
        .route("/api/auth/login", post(api::auth::login))
        .route("/api/auth/logout", post(api::auth::logout))
        .route("/api/auth/session", get(api::auth::session))
        .route(
            "/api/auth/forgot-password",
            post(api::auth::forgot_password),
        )
        .route("/api/auth/reset-password", post(api::auth::reset_password))
        .route("/api/audit-logs", get(api::auth::list_audit_logs))
        .route("/audit-logs", get(api::auth::list_audit_logs))
        .layer(cors)
        .layer(TraceLayer::new_for_http())
        .with_state(state);

    let listener = TcpListener::bind(&config.bind_addr).await?;
    tracing::info!(addr = %config.bind_addr, "listening");
    axum::serve(
        listener,
        app.into_make_service_with_connect_info::<std::net::SocketAddr>(),
    )
    .await?;

    Ok(())
}

struct AppConfig {
    bind_addr: String,
    app_database_url: String,
    llama_chat_url: String,
    llama_embedding_url: String,
    /// "llama_cpp" (default) or "helix" — selects which LlmClient impl backs
    /// the agent. Embeddings always go through llama_embedding_url regardless
    /// of provider, since Helix has no /v1/embeddings route.
    llm_provider: String,
    helix_api_key: Option<String>,
    helix_base_url: String,
    helix_chat_model: String,
    /// Exact origin the frontend is served from. Needed because credentialed
    /// requests (cookies) can't use a wildcard `Access-Control-Allow-Origin`
    /// — see the CORS layer below.
    frontend_origin: String,
}

impl AppConfig {
    fn from_env() -> anyhow::Result<Self> {
        Ok(Self {
            bind_addr: std::env::var("BIND_ADDR").unwrap_or_else(|_| "0.0.0.0:9080".into()),

            app_database_url: std::env::var("APP_DATABASE_URL")?,

            llama_chat_url: std::env::var("LLAMA_CHAT_URL")
                .unwrap_or_else(|_| "http://127.0.0.1:8080".into()),

            llama_embedding_url: std::env::var("LLAMA_EMBEDDING_URL")
                .unwrap_or_else(|_| "http://127.0.0.1:8081".into()),

            llm_provider: std::env::var("LLM_PROVIDER").unwrap_or_else(|_| "llama_cpp".into()),

            helix_api_key: std::env::var("HELIX_API_KEY").ok(),

            helix_base_url: std::env::var("HELIX_BASE_URL")
                .unwrap_or_else(|_| "https://helix.iam-z.site".into()),

            helix_chat_model: std::env::var("HELIX_CHAT_MODEL")
                .unwrap_or_else(|_| "qwen.qwen3-coder-next".into()),

            frontend_origin: std::env::var("FRONTEND_ORIGIN")
                .unwrap_or_else(|_| "http://localhost:3000".into()),
        })
    }
}
