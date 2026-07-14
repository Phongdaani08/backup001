# Tech Stack

Stack ที่ตัดสินใจแล้วตามที่ทีมเลือก: Next.js (frontend), FastAPI + LangChain (AI backend), Data Warehouse (Postgres/Snowflake/BigQuery)

## Frontend
- Next.js 14 (App Router)
- React 18
- TypeScript
- Tailwind CSS
- shadcn/ui
- Recharts / ECharts
- Zustand (state)
- TanStack Query
- Socket.io-client

## BFF / Gateway
- Next.js API Routes / Route Handlers
- NextAuth.js
- tRPC (optional, internal)

## AI / Core Backend
- Python 3.11
- FastAPI
- LangChain
- LangGraph (orchestration)
- Pydantic v2
- SQLAlchemy (introspection)
- SQLGlot (SQL validate/parse)
- Uvicorn/Gunicorn

## LLM Providers
- Claude (Anthropic API)
- OpenAI GPT-4o (fallback/alt)
- Local model via Ollama (self-host option)

## Data Sources
- PostgreSQL
- Snowflake
- BigQuery
- (adapter pattern เพิ่มได้: MySQL, Redshift, ClickHouse)

## App Datastore
- PostgreSQL (app DB: users, dashboards, chats)
- Redis (cache, query result TTL, pub/sub)
- S3 / MinIO (export files, snapshot images)

## Realtime
- WebSocket (FastAPI / Socket.io server)
- Redis Pub/Sub
- Polling fallback (long-poll)

## Infra / DevOps
- Docker / docker-compose (self-host)
- Kubernetes + Helm chart (cloud)
- GitHub Actions (CI/CD)
- Terraform (cloud infra)

## Observability
- OpenTelemetry
- Prometheus + Grafana
- Loki (logs)
- Sentry (error tracking)
- Langfuse (LLM trace/eval)

## เหตุผลของตัวเลือกหลัก
- **FastAPI + LangChain** vs Node.js LLM stack
  - ecosystem text-to-SQL ของ Python (LangChain SQL agent, SQLGlot, semantic layer libs) โตเร็วกว่า และ data analyst ในทีมถนัด Python อยู่แล้ว ทำให้ analyst ช่วยดู prompt/logic ได้โดยตรง
- **LangGraph** vs LangChain Agent แบบ loop เปล่า
  - ควบคุม state machine ของ pipeline (clarify → generate SQL → validate → execute → chart) ได้ชัดเจน debug ง่ายกว่า agent แบบ free-form
- **Next.js App Router** vs React + Vite
  - SSR ช่วยให้หน้า shared dashboard (public link) โหลดไวและ SEO/preview-friendly (เช่น แชร์ลิงก์ใน Slack เห็น preview) + API routes ใน repo เดียวลด overhead
- **SQLGlot** vs parse SQL เอง / regex
  - ใช้ validate ว่า SQL ที่ LLM generate ไม่มีคำสั่งอันตราย (DROP/DELETE/UPDATE) และแปลง dialect ระหว่าง Postgres/Snowflake/BigQuery ได้
- **Redis** vs in-memory cache เฉพาะ backend
  - ใช้ทั้ง cache ผลลัพธ์ query (TTL), pub/sub สำหรับ realtime dashboard update, และ rate-limit ในที่เดียว
