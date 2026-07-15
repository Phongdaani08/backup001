use crate::api::auth::audit::log_audit;
use crate::api::auth::password::hash_password;
use sqlx::{PgPool, Row};
use uuid::Uuid;

pub async fn seed_default_users(pool: &PgPool) -> Result<(), anyhow::Error> {
    // 1. Seed Admin
    let admin_email = "admin@company.com";
    let admin_exists = sqlx::query!("SELECT id FROM users WHERE email = $1", admin_email)
        .fetch_optional(pool)
        .await?;

    if admin_exists.is_none() {
        tracing::info!("Seeding default admin user: {}", admin_email);
        let password_hash = hash_password("command-center").map_err(|e| anyhow::anyhow!(e))?;

        let mut tx = pool.begin().await?;

        let user_id = sqlx::query!(
            "INSERT INTO users (email, password_hash, name) VALUES ($1, $2, $3) RETURNING id",
            admin_email,
            password_hash,
            "admin"
        )
        .fetch_one(&mut *tx)
        .await?
        .id;

        // Insert or select default workspace
        let workspace_id = match sqlx::query!(
            "INSERT INTO workspaces (name, slug, created_by) VALUES ($1, $2, $3) ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name RETURNING id",
            "Default Workspace",
            "default",
            user_id
        )
        .fetch_one(&mut *tx)
        .await {
            Ok(row) => row.id,
            Err(_) => {
                sqlx::query!("SELECT id FROM workspaces WHERE slug = 'default'")
                    .fetch_one(&mut *tx)
                    .await?
                    .id
            }
        };

        // Fetch Admin role
        let role_id = sqlx::query!("SELECT id FROM roles WHERE name = 'admin' LIMIT 1")
            .fetch_one(&mut *tx)
            .await?
            .id;

        // Map role
        sqlx::query!(
            "INSERT INTO user_workspaces (user_id, workspace_id, role_id) VALUES ($1, $2, $3) ON CONFLICT (user_id, workspace_id) DO NOTHING",
            user_id,
            workspace_id,
            role_id
        )
        .execute(&mut *tx)
        .await?;

        tx.commit().await?;
    }

    // 2. Seed Regular User
    let user_email = "user@company.com";
    let user_exists = sqlx::query!("SELECT id FROM users WHERE email = $1", user_email)
        .fetch_optional(pool)
        .await?;

    if user_exists.is_none() {
        tracing::info!("Seeding default regular user: {}", user_email);
        let password_hash = hash_password("command-center").map_err(|e| anyhow::anyhow!(e))?;

        let mut tx = pool.begin().await?;

        let user_id = sqlx::query!(
            "INSERT INTO users (email, password_hash, name) VALUES ($1, $2, $3) RETURNING id",
            user_email,
            password_hash,
            "user"
        )
        .fetch_one(&mut *tx)
        .await?
        .id;

        let workspace_id = sqlx::query!("SELECT id FROM workspaces WHERE slug = 'default'")
            .fetch_one(&mut *tx)
            .await?
            .id;

        // Fetch Viewer role
        let role_id = sqlx::query!("SELECT id FROM roles WHERE name = 'viewer' LIMIT 1")
            .fetch_one(&mut *tx)
            .await?
            .id;

        // Map role
        sqlx::query!(
            "INSERT INTO user_workspaces (user_id, workspace_id, role_id) VALUES ($1, $2, $3) ON CONFLICT (user_id, workspace_id) DO NOTHING",
            user_id,
            workspace_id,
            role_id
        )
        .execute(&mut *tx)
        .await?;

        tx.commit().await?;
    }

    // 3. Seed Audit Logs only if APP_ENV is not production and audit_logs is empty
    let app_env = std::env::var("APP_ENV").unwrap_or_else(|_| "development".to_string());
    if app_env != "production" {
        let count_row = sqlx::query("SELECT COUNT(*) as count FROM audit_logs")
            .fetch_one(pool)
            .await?;
        let count: i64 = count_row.try_get("count").unwrap_or(0);
        if count == 0 {
            tracing::info!("Seeding default audit logs for development...");
            
            // Get user IDs
            let admin_id = sqlx::query!("SELECT id FROM users WHERE email = $1", admin_email)
                .fetch_one(pool)
                .await?
                .id;
            let user_id = sqlx::query!("SELECT id FROM users WHERE email = $1", user_email)
                .fetch_one(pool)
                .await?
                .id;

            // Log 1: Generated SQL success
            log_audit(
                pool,
                Some(admin_id),
                "Generated SQL",
                Some("database"),
                Some("Sales DW"),
                "SUCCESS",
                Some("192.168.1.4"),
                Some("Mozilla/5.0 (Windows NT 10.0; Win64; x64)"),
                serde_json::json!({
                    "sql": "SELECT *\nFROM sales\nWHERE region = \"North America\"\nLIMIT 100;",
                    "query": "Show all sales from North America"
                }),
            )
            .await;

            // Log 2: Permission Denied
            log_audit(
                pool,
                Some(user_id),
                "Permission Denied",
                Some("Dashboard: Revenue (Confidential)"),
                None,
                "FAILED",
                Some("10.0.45.212"),
                Some("Mozilla/5.0 (Windows NT 10.0; Win64; x64)"),
                serde_json::json!({
                    "action": "view_dashboard",
                    "resource": "Dashboard: Revenue (Confidential)",
                    "error": "Access denied. Required role: Admin/Editor. User role: Viewer."
                }),
            )
            .await;

            // Log 3: API Authentication Success
            log_audit(
                pool,
                None, // System
                "API Authentication",
                Some("Auth Service v2"),
                None,
                "SUCCESS",
                Some("Internal Network"),
                Some("Go-http-client/1.1"),
                serde_json::json!({
                    "client_id": "sync-worker-02",
                    "scope": "read:metadata",
                    "grant_type": "client_credentials",
                    "token_issued": true
                }),
            )
            .await;

            // Log 4: Configuration Updated Warning
            log_audit(
                pool,
                Some(admin_id),
                "Configuration Updated",
                Some("API Gateway Settings"),
                None,
                "WARNING",
                Some("203.0.113.45"),
                Some("Mozilla/5.0 (Windows NT 10.0; Win64; x64)"),
                serde_json::json!({
                    "updated_parameter": "api_gateway.rate_limit.max_requests",
                    "previous_value": "100",
                    "new_value": "500",
                    "reason": "High incoming batch volume"
                }),
            )
            .await;

            // Log 5: User Login success
            log_audit(
                pool,
                Some(admin_id),
                "USER_LOGIN",
                Some("SSO Portal"),
                None,
                "SUCCESS",
                Some("192.168.1.4"),
                Some("Mozilla/5.0 (Windows NT 10.0; Win64; x64)"),
                serde_json::json!({
                    "auth_method": "SSO Single Sign-On",
                    "identity_provider": "Okta Cloud"
                }),
            )
            .await;
        }
    }

    // 4. Seed role_permissions if it is empty
    let count_rp = sqlx::query("SELECT COUNT(*) as count FROM role_permissions")
        .fetch_one(pool)
        .await?;
    let rp_count: i64 = count_rp.try_get("count").unwrap_or(0);
    if rp_count == 0 {
        tracing::info!("Seeding default role-permission mappings...");
        let mut tx = pool.begin().await?;

        // Get roles
        let admin_role_id: Uuid = sqlx::query("SELECT id FROM roles WHERE name = 'admin'")
            .fetch_one(&mut *tx)
            .await?
            .try_get("id")?;
        let owner_role_id: Uuid = sqlx::query("SELECT id FROM roles WHERE name = 'owner'")
            .fetch_one(&mut *tx)
            .await?
            .try_get("id")?;
        let editor_role_id: Uuid = sqlx::query("SELECT id FROM roles WHERE name = 'editor'")
            .fetch_one(&mut *tx)
            .await?
            .try_get("id")?;
        let viewer_role_id: Uuid = sqlx::query("SELECT id FROM roles WHERE name = 'viewer'")
            .fetch_one(&mut *tx)
            .await?
            .try_get("id")?;

        // Get all permissions
        let perms = sqlx::query("SELECT id, code FROM permissions")
            .fetch_all(&mut *tx)
            .await?;

        for perm in perms {
            let perm_id: Uuid = perm.try_get("id")?;
            let perm_code: String = perm.try_get("code")?;

            // Admin and Owner get all permissions
            sqlx::query("INSERT INTO role_permissions (role_id, permission_id) VALUES ($1, $2) ON CONFLICT DO NOTHING")
                .bind(admin_role_id)
                .bind(perm_id)
                .execute(&mut *tx)
                .await?;

            sqlx::query("INSERT INTO role_permissions (role_id, permission_id) VALUES ($1, $2) ON CONFLICT DO NOTHING")
                .bind(owner_role_id)
                .bind(perm_id)
                .execute(&mut *tx)
                .await?;

            // Editor permissions
            if perm_code == "chat:read"
                || perm_code == "chat:write"
                || perm_code == "dashboard:read"
                || perm_code == "dashboard:write"
                || perm_code == "dashboard:delete"
                || perm_code == "model:read"
                || perm_code == "workspace:read"
                || perm_code == "member:read"
                || perm_code == "prompt:read"
                || perm_code == "prompt:write"
            {
                sqlx::query("INSERT INTO role_permissions (role_id, permission_id) VALUES ($1, $2) ON CONFLICT DO NOTHING")
                    .bind(editor_role_id)
                    .bind(perm_id)
                    .execute(&mut *tx)
                    .await?;
            }

            // Viewer permissions
            if perm_code == "chat:read"
                || perm_code == "chat:write"
                || perm_code == "dashboard:read"
                || perm_code == "workspace:read"
                || perm_code == "member:read"
            {
                sqlx::query("INSERT INTO role_permissions (role_id, permission_id) VALUES ($1, $2) ON CONFLICT DO NOTHING")
                    .bind(viewer_role_id)
                    .bind(perm_id)
                    .execute(&mut *tx)
                    .await?;
            }
        }

        tx.commit().await?;
    }

    Ok(())
}
