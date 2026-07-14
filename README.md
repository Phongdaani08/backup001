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
| `backend/` | Rust API (`text2sql-backend`, Axum + sqlx). Runs the retrieval → SQL-generation → validation → execution agent loop, talks to two llama.cpp model servers (chat + embedding), and stores conversations/schema RAG index in Postgres (pgvector). |
| `frontend/` | The main Next.js app — auth (NextAuth + Redis), dashboards, chat UI, data source management. Proxies API calls through a BFF route (`/api/[...path]`) to a "Core Backend" (`FASTAPI_CORE_URL`) that is not part of this repo yet. |
| `frontend-Test (LLM)/` | A thin Next.js UI that talks directly to `backend/` — useful for exercising the agent/chat pipeline without the full auth/dashboard stack. |

`backend/` and `frontend/` each have their own **database** (`text2sql` and
`genbi`), but both live on the same `postgres-backend` Postgres instance —
there's only one Postgres container. `postgres-init/` creates the `genbi`
database and loads `frontend/database/schema.sql` into it on first boot.

## How to run it (Docker Compose)

1. **Configure env vars**
   ```bash
   cp .env.example .env
   ```
   Defaults work for local dev as-is. Change `NEXTAUTH_SECRET` for anything
   beyond your own machine.

2. **(Optional) add LLM models** — `backend/` needs a chat model and an
   embedding model. Either:
   - Drop two GGUF files into `./models/` and set `LLAMA_CHAT_MODEL_FILE` /
     `LLAMA_EMBEDDING_MODEL_FILE` in `.env` to their filenames, or
   - Point `LLAMA_CHAT_URL` / `LLAMA_EMBEDDING_URL` (in `docker-compose.yml`,
     under the `backend` service) at an external OpenAI-compatible AI
     gateway instead of the local `llama-chat`/`llama-embedding` containers.

   Without either, everything else still starts and runs fine — only actual
   chat/agent requests will fail.

3. **Start everything**
   ```bash
   docker compose up --build -d
   ```
   This builds `backend`, `frontend`, and `frontend-test-llm`, and starts
   `postgres-backend`, `redis`, and (if you added models) the two llama.cpp
   servers. Check status with `docker compose ps` — `postgres-backend`,
   `redis`, and `backend` should report `healthy`.

4. **Seed a login user for the main app** (one-time, `genbi` DB starts empty):
   ```bash
   docker compose exec frontend npm run db:seed
   ```
   Prints an admin (`admin@company.com` / `command-center`) and viewer
   (`user@company.com` / `command-center`) account — change these via
   `AUTH_DEMO_EMAIL` / `AUTH_DEMO_PASSWORD` in `.env` before seeding if you
   want different credentials.

5. **Open it**

   | Service | URL |
   |---|---|
   | `frontend` (main app — log in here) | http://localhost:3000 |
   | `frontend-test-llm` (backend test UI) | http://localhost:3001 |
   | `backend` (Rust API) | http://localhost:9080/health |
   | `postgres-backend` (`text2sql` + `genbi` DBs) | localhost:5432 |
   | `redis` | localhost:6379 |
   | `llama-chat` / `llama-embedding` (if started) | localhost:8082 / localhost:8083 |

To stop everything: `docker compose down` (add `-v` to also wipe the
Postgres volume and start clean next time).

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
