# GenBI

AI-powered business intelligence: chat with your data in natural language,
get generated SQL and interactive dashboards back. A natural-language
question is turned into SQL by an agent that retrieves relevant schema
context (RAG), generates and validates a query, runs it against your
database, and returns results the frontend can visualize.

## Architecture

This is a monorepo with three independently deployable pieces:

| Path | What it is |
|---|---|
| `backend/` | Rust API (`text2sql-backend`, Axum + sqlx). Runs the retrieval → SQL-generation → validation → execution agent loop, talks to two llama.cpp model servers (chat + embedding), and stores conversations/schema RAG index in its own Postgres (pgvector). |
| `frontend/` | The main Next.js app — auth (NextAuth, its own Postgres + Redis), dashboards, chat UI, data source management. Proxies API calls through a BFF route (`/api/[...path]`) to a "Core Backend" (`FASTAPI_CORE_URL`) that is not part of this repo yet. |
| `frontend-Test (LLM)/` | A thin Next.js UI that talks directly to `backend/` — useful for exercising the agent/chat pipeline without the full auth/dashboard stack. |

## Quick start (Docker Compose)

```bash
cp .env.example .env
# edit .env: at minimum set NEXTAUTH_SECRET for real use

# backend/ needs two GGUF models (chat + embedding) — drop them in ./models
# and point LLAMA_CHAT_MODEL_FILE / LLAMA_EMBEDDING_MODEL_FILE at them in .env

docker compose up --build
```

| Service | URL |
|---|---|
| `frontend` (main app) | http://localhost:3000 |
| `frontend-test-llm` (backend test UI) | http://localhost:3001 |
| `backend` (Rust API) | http://localhost:9080 |
| `postgres-backend` (backend's pgvector DB) | localhost:5432 |
| `postgres-frontend` (frontend's auth DB) | localhost:5433 |
| `redis` | localhost:6379 |
| `llama-chat` / `llama-embedding` | localhost:8082 / localhost:8083 |

Notes:
- `frontend`'s BFF proxy (`FASTAPI_CORE_URL`) points at a Core Backend that
  doesn't exist in this repo/compose file yet — requests through it will fail
  until a real service is reachable there.
- `NEXTAUTH_SECRET` in `.env.example` is a dev-only placeholder — replace it
  for anything beyond local development.

## Development (running pieces individually)

**backend/**
```bash
cd backend
cp .env.example .env   # set APP_DATABASE_URL, LLAMA_CHAT_URL, LLAMA_EMBEDDING_URL
cargo run
```

**frontend/**
```bash
cd frontend
cp .env.example .env.local
npm install
npm run dev             # http://localhost:3000
npm run db:seed         # create the first admin user (uses AUTH_DEMO_EMAIL/PASSWORD)
npm test                # vitest
```

**frontend-Test (LLM)/**
```bash
cd "frontend-Test (LLM)"
npm install
npm run dev              # http://localhost:3000 — set NEXT_PUBLIC_BACKEND_URL if backend isn't on :9080
```

## CI & branching

See [`CONTRIBUTING.md`](CONTRIBUTING.md) for the branching strategy
(GitHub Flow off `develop`). Backend CI (`fmt`, `clippy`, `test`, `build`)
runs via [`.github/workflows/backend-ci.yml`](.github/workflows/backend-ci.yml)
on changes under `backend/`.
