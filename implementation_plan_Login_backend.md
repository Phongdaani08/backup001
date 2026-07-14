# Architecture Plan - Pure Rust Backend Integration

This plan corrects the system architecture to satisfy two requirements:
1. **Frontend/BFF must never talk to the Database directly** (removing all SQL queries and `pg` database client operations from the Next.js codebase).
2. **The backend must be entirely in Rust** (running at port 8000). The Next.js BFF server will only communicate with this Rust backend via HTTP/REST APIs.

---

## Current Architecture vs Proposed Pure Rust Architecture

```mermaid
graph TD
    subgraph Current Architecture
        A1[Browser UI] --> B1[Next.js Server / BFF]
        B1 -- "Direct DB Queries (NextAuth & Reset Tokens)" --> C1[(PostgreSQL Database)]
        B1 -- "Proxied LLM Requests (Port 8000)" --> D1[Rust Backend - Not running/separate]
    end

    subgraph Proposed Pure Rust Architecture
        A2[Browser UI] --> B2[Next.js Server / BFF]
        B2 -- "Proxied HTTP REST / API Requests" --> D2[Rust Backend - Port 8000]
        D2 -- "Direct SQL Queries (All DB Operations)" --> C2[(PostgreSQL Database)]
    end
```

---

## User Review Required

> [!IMPORTANT]
> - **No Database Client in Next.js**: We will completely remove `src/lib/db.ts` and the `pg` npm package from Next.js.
> - **Next.js Auth & Password Reset**: Next.js auth/reset-token validation will perform API calls to the Rust backend (e.g. `GET /api/v1/auth/user?email=...`) rather than querying the database.
> - **Rust Backend Responsibility**: You must run the Rust Backend at `http://localhost:8000`. The Rust Backend will own the Database Pool (`sqlx` or `diesel`) and handle all database read/write queries.

---

## Proposed Changes

### Next.js BFF (Frontend Repository)

#### [DELETE] [db.ts](file:///C:/Users/admin/Downloads/Helix_Scroll_-AI_GenBI/src/lib/db.ts)
Remove the PostgreSQL connection pool singleton and all direct SQL querying logic from the Next.js server-side code.

#### [MODIFY] [pg-db.ts](file:///C:/Users/admin/Downloads/Helix_Scroll_-AI_GenBI/src/lib/auth/pg-db.ts)
Rewrite `PostgresUserDatabase` database methods to fetch API endpoints from the Rust Core Backend (`FASTAPI_CORE_URL`) instead of using direct SQL `query` statements.
- `getUserByEmail(email)` -> `GET /api/v1/auth/user?email=...`
- `updateUserPassword(email, password)` -> `POST /api/v1/auth/reset-password`
- `createResetToken(email, token, expiresAt)` -> `POST /api/v1/auth/reset-token`
- `validateResetToken(token)` -> `GET /api/v1/auth/reset-token?token=...`
- `markTokenAsUsed(token)` -> `PUT /api/v1/auth/reset-token/use`

#### [MODIFY] [package.json](file:///C:/Users/admin/Downloads/Helix_Scroll_-AI_GenBI/package.json)
Remove `"pg"` dependency from package dependencies.

---

### Rust Core Backend (Backend Repository - Port 8000)

#### [NEW] [Cargo.toml]
Create/configure the Rust project Cargo dependencies (using `axum`, `tokio`, `sqlx` with `postgres`, `serde`, and `argon2` for password hashing).

#### [NEW] [main.rs]
Initialize the Axum server, database pool (`sqlx::PgPool`), and routing.

#### [NEW] [auth.rs]
Implement the following endpoint handlers which interface with PostgreSQL to manage authentication logic:
1. `GET /api/v1/auth/user` (Fetch user details and password hash for NextAuth validation)
2. `POST /api/v1/auth/reset-password` (Update user's password hash in `users` table)
3. `POST /api/v1/auth/reset-token` (Save reset token mapping)
4. `GET /api/v1/auth/reset-token` (Validate token matching)
5. `PUT /api/v1/auth/reset-token/use` (Mark reset token as used)

---

## Verification Plan

### Manual Verification
1. Run the Rust Backend on port 8000.
2. Run the Next.js app in dev mode (`npm run dev`).
3. Verify that logging in works (which calls Next.js -> Rust Auth Endpoint -> PostgreSQL).
4. Verify that requesting a password reset works.
5. Verify that no database drivers (`pg`) are installed or called in the Next.js process.
