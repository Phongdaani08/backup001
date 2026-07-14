# Project Scope Definition Task Epic 4 Define MVP, Phase 2, and out-of-scope capabilities

## Purpose
เอกสารนี้กำหนดขอบเขตงานสำหรับเฟสเดียวของโปรเจค GenBI โดยอ้างอิงจากทุกไฟล์ใน workspace: `requirements_baseline.md`, `User_Flow_UI.md`, `GenBI_Text_to_SQL_Journey.xml`, `genbi_vertical_bpmn.xml`, `tech_stack.md`, `tech_stack_additional.md`, และข้อความสรุปวิสัยทัศน์ / product bible.

เป้าหมายหลักของเฟสนี้คือสร้างระบบ Internal Web Application สำหรับ Conversational Analytics ที่ผู้ใช้ถามคำถามด้วยภาษาธรรมชาติ แล้วได้ผลลัพธ์เป็น SQL, chart/table/dashboard และแชร์ได้ โดยไม่สร้างหรือแก้ไขข้อมูลในแหล่งข้อมูลของลูกค้า

---

## สิ่งที่เราต้องทำ (In-Scope)

### 1. Core Product Features
- Conversational Text-to-SQL chat UI รองรับภาษาไทยและอังกฤษ
- ระบบแปลงคำถามเป็น SQL โดยใช้ semantic layer + LLM
- แสดง SQL ที่รันจริงให้ผู้ใช้ตรวจสอบได้ทุกครั้ง
- ตอบกลับเป็นผลลัพธ์ที่มี visualization เช่น Table, KPI, Line, Bar, Pie, Area, Scatter
- รองรับคำถามต่อเนื่องใน conversation เดิม
- รองรับการเลือก data source ที่ผูกไว้และเลือก LLM ที่ได้รับอนุญาต
- สามารถกด Share dashboard / chart และสร้าง public URL ได้
- รองรับการ Pin chart ลง Dashboard
- รองรับ CSV export ตาม permission
- ระบบต้องมี self-heal retry loop สำหรับ SQL repair สูงสุด 2 รอบ
- SQL safety validation: AST parse, คำสั่ง Read-only เท่านั้น, block INSERT/UPDATE/DELETE/DROP/ALTER/CREATE/TRUNCATE
- บังคับ schema/table/column allowlist และ permission control ก่อนรัน query
- บังคับ row limit default 50,000 และ query timeout default 15s
- รองรับ error handling: SQL repair, DB Error, Max Retry Exceeded, แจ้งผู้ใช้ชัดเจน
- รองรับการแสดงผล raw data คู่กับ chart และ SQL transparency panel
- ฟีเจอร์ user flow หน้า error ให้ผู้ใช้เลือกแก้ prompt ใหม่หรือใช้ suggestion จาก AI

### 2. Authentication, Authorization, Workspace และ Roles
- ต้องมีระบบ login ก่อนใช้งาน chat และ query
- รองรับ email/password และ OAuth (Google) ตามนโยบายองค์กร
- Administrator สร้างบัญชีผู้ใช้และจัดการ user role
- ไม่มี Open Self-registration
- รองรับ multi-tenant workspace
- Roles: Owner, Editor, Viewer
- Owner เพิ่ม user ใน workspace/dashboard ได้, กำหนด Editor/Viewer, ไม่สามารถสร้าง Administrator ได้
- Permission matrix ต้องบังคับทั้ง UI, API, Retrieval, Query Execution
- Public Viewer ดูได้เฉพาะ dashboard แชร์ และไม่สามารถสร้าง query ใหม่
- การแชร์ permission-based และ public link ต้องมี scope, revoke ได้

### 3. Data Source, Datasource Adapter และ Execution
- เชื่อมแหล่งข้อมูลแบบ read-only เท่านั้น
- รองรับ PostgreSQL, Snowflake, BigQuery ในเฟสแรก
- Data source adapter ต้องรองรับ connection test, schema introspection, query execution
- Application PostgreSQL แยกจาก datasource PostgreSQL
- GenBI ไม่สร้างหรือจัดการ Data Warehouse ของลูกค้า
- ไม่แก้ไขหรือลบข้อมูลในแหล่งข้อมูลของลูกค้า
- ใช้ read-only credentials สำหรับ query execution
- ใช้ connector adapter pattern เพื่อรองรับ provider ใหม่ในอนาคต
- มี refresh / cache layer: Redis cache, cache TTL default 60 วินาที, dashboard refresh default 5 นาที
- รองรับ manual refresh และ polling fallback / websocket update

### 4. Knowledge Ingestion / Semantic Layer / Agentic RAG
- มี internal knowledge ingestion pipeline สำหรับ schema, metadata, glossary, metric, join, verified SQL, เอกสาร
- pipeline รองรับ parse, normalize, chunk, embed, index, update, delete, re-index
- รองรับ schema version และ schema drift
- ใช้ dense + sparse retrieval, metadata filter, rank fusion, reranking
- ใช้ vector database เป็น repository ของข้อมูลความรู้
- Agentic RAG สร้าง context ที่เหมาะสมสำหรับ Text-to-SQL
- Semantic layer ต้องช่วยลด hallucination และเป็น context หลักแทน raw schema

### 5. Local / External LLM Provider Support
- รองรับ Local LLM หลายโมเดล และ External AI Provider (BYOK)
- Administrator ลงทะเบียน, enable/disable model และ provider allowlist ได้
- ผู้ใช้เลือกได้เฉพาะโมเดลที่ได้รับอนุญาต และกำหนด default model ได้
- Local LLM ต้องผ่าน compatibility/evaluation ก่อนใช้งาน
- External provider ใช้ API key ของผู้ใช้/องค์กรเอง, GenBI ไม่เป็นผู้จ่ายค่า API
- Credential ต้องเข้ารหัสและไม่ปรากฏใน log/error
- Adapter pattern แปลง request/response/error เป็น contract กลาง
- ห้าม fallback อัตโนมัติไป external provider โดยไม่ได้รับอนุญาต

### 6. Admin / Monitoring / Audit
- Administrator dashboard แสดง user activity, query count, model/provider usage, datasources status, error rate
- มี audit log สำหรับกิจกรรมสำคัญ เช่น login, generated SQL, query execution, permission changes, sharing
- Monitor ต้องไม่ละเมิด data access policy และยังต้องกำหนดขอบเขตการเห็น prompt/sql/result content
- มี logging อย่างน้อยระดับ retention และ redaction policy
- มี usage/cost metadata log สำหรับ LLM API spending
- มี golden evaluation dataset และ regression test เมื่อเปลี่ยน model/prompt/retrieval/workflow

### 7. Non-Functional Requirements
- Performance target: p50 < 4s, p95 < 10s end-to-end, chart render < 300ms
- Availability target: uptime ≥ 99.5%
- Concurrency target: workspace users ≥ 200, shared viewers ≥ 1,000
- Security: AES-256 encryption for credentials at rest, secret management
- Accessibility: WCAG AA
- i18n: UI และคำถามรองรับไทย/อังกฤษ
- Portability: deploy ได้ self-host ด้วย docker-compose และ cloud ด้วย Kubernetes
- Observability: OpenTelemetry, Prometheus/Grafana, Loki, Sentry, Langfuse

### 8. System Architecture / Tech Stack
- Frontend: Next.js 14, React 18, TypeScript, Tailwind CSS, shadcn/ui, Recharts/ECharts, Zustand, TanStack Query
- BFF/Gateway: Next.js API Routes / Route Handlers, NextAuth.js, optional tRPC
- AI backend: Python 3.11, FastAPI, LangChain, LangGraph, Pydantic v2, SQLAlchemy, SQLGlot, Uvicorn/Gunicorn
- Data store: PostgreSQL app DB, Redis cache/pubsub, S3/MinIO export
- Realtime: WebSocket + Redis pub/sub, polling fallback
- Infra: Docker/docker-compose, Kubernetes/Helm, GitHub Actions, Terraform
- LLM Providers: Claude, OpenAI GPT-4o, Local model via Ollama, Qwen 3.6 optional

### 9. Error Categories & Terminal Workflow States
เพื่อรองรับการจัดการข้อผิดพลาดและควบคุมสถานะการทำงานในแง่เทคนิคอย่างมีประสิทธิภาพ ระบบจะมีการแบ่งหมวดหมู่ข้อผิดพลาดและสถานะการทำงานดังนี้ โดยเน้นการรองรับกรณีสุดวิสัย (Edge Cases) เพื่อป้องกันไม่ให้เกิดความสับสนระหว่างระบบล่มและเงื่อนไขการทำงานจำกัด:

#### 9.1 Error Categories (หมวดหมู่ของข้อผิดพลาด)
เพื่อช่วยให้ระบบ Frontend สามารถแสดงผลหน้าจอได้อย่างถูกต้องเหมาะสม และช่วยให้ Backend ดำเนินการตอบสนองตามสถานการณ์ได้จริง ระบบจะแบ่งประเภทข้อผิดพลาดออกเป็น 5 กลุ่มหลัก:

| หมวดหมู่ (Category) | ความหมาย | ตัวอย่างเหตุการณ์ใน GenBI | วิธีรับมือเบื้องต้น (Mitigation) |
| :--- | :--- | :--- | :--- |
| **1. User Intent / Semantic Errors** | ความผิดพลาดจากฝั่งผู้ใช้ หรือคำถามไม่ชัดเจนกำกวม | พิมพ์คำถามกำกวม เช่น *"ขอดูยอดหน่อย"* (ยอดขายประเภทไหน, ช่วงเวลาใด) | ไม่นับเป็น System Error แต่จะเปลี่ยน State เป็นต้องการคำชี้แจง (Clarification) เพื่อถามกลับไปยังผู้ใช้ |
| **2. AI / Generation Errors** | LLM ประมวลผลผิดพลาด เกิดการหลอน (Hallucination) หรือไวยากรณ์ผิด | LLM สร้าง SQL ผิด Syntax หรืออ้างอิงชื่อ Table/Column ที่ไม่มีอยู่จริงใน Semantic Layer | เข้าสู่กระบวนการ AI Self-heal / Retry เพื่อให้ LLM ซ่อมแซมคำสั่ง (จำกัดการซ่อมสูงสุด 2 รอบตามสเปค) |
| **3. Security / Policy Violations** | ละเมิดกฎความปลอดภัย การเข้าถึงสิทธิ์ หรือข้อกำหนดที่อนุญาต | LLM พยายามสร้างคำสั่งที่เป็นอันตราย (เช่น `DROP TABLE`) หรือผู้ใช้พยายาม Query ข้อมูลที่ไม่มีสิทธิ์เข้าถึง (เช่น ข้อมูลเงินเดือน) | บล็อกทันทีที่ฝั่ง SQL Validator (SQLGlot) และแสดงหน้าต่างแจ้งข้อผิดพลาดให้ผู้ใช้ทราบทันทีว่าไม่มีสิทธิ์เข้าถึง |
| **4. External System Errors** | ระบบปลายทางขัดข้อง เสียหาย หรือไม่สามารถติดต่อได้ (ไม่รวมกรณีคำสั่งช้า) | Database ปลายทางของลูกค้าปิดบริการ/ล่ม (Crash), ระบบ Network องค์กรขาดหาย, หรือ API ของ External LLM Provider ล่ม | Fallback แจ้งเตือนข้อผิดพลาดเชิงระบบกับผู้ใช้ตรงๆ โดยไม่ต้องพยายามส่งให้ LLM แก้ไขเพื่อประหยัดเวลาและ Token |
| **5. Performance & Constraints Violations** | ข้อจำกัดด้านประสิทธิภาพและขอบเขตข้อมูลของระบบขัดข้อง | คำสั่ง SQL ใช้เวลารันนานเกิน 15 วินาที หรือปริมาณผลลัพธ์มีจำนวนแถวมากกว่า 50,000 แถว | ยกเลิกคำสั่ง (สำหรับ Timeout) หรือตัดทอนข้อมูลพร้อมแจ้งเตือนผู้ใช้ตามเงื่อนไขเพื่อรักษาความเสถียรของระบบ |

#### 9.2 Terminal Workflow States (สถานะสิ้นสุดของ Workflow)
เนื่องจากระบบใช้ LangGraph ในการควบคุม Pipeline การทำงานแบบ State Machine จึงต้องมีการกำหนด Terminal States (สถานะสิ้นสุด) เพื่อเป็นป้ายหยุดการทำงานสุดท้าย ป้องกันไม่ให้เกิด Infinite Loop, การทำงานซ้ำซ้อนจนเกินขีดจำกัด, หรือการสิ้นเปลืองทรัพยากรระบบและ Token LLM โดยเปล่าประโยชน์:

| สถานะ (Terminal State) | ความหมายและพฤติกรรมของระบบ |
| :--- | :--- |
| **`SUCCESS`** | การดำเนินงานสมบูรณ์แบบ (Happy Path): แปลงเป็น SQL สำเร็จ -> รันผ่าน SQL Validator -> ดึงข้อมูลจากฐานข้อมูลได้สำเร็จ (ช่วง 1 ถึง 49,999 แถว) -> เลือกและสร้างกราฟ/ตาราง (DashboardSpec) -> ส่งผลลัพธ์ให้ Frontend แสดงผล |
| **`PARTIAL_SUCCESS`** | รัน SQL ผ่านและได้ข้อมูล แต่จำนวนแถวถึงขีดจำกัดสูงสุด (50,000 แถว) ระบบจะตัดข้อมูลมาแสดงผลเฉพาะ 50,000 แถวแรก และส่งสถานะพร้อม Warning Flag ไปยัง Frontend เพื่อแสดง Banner แจ้งเตือนผู้ใช้ว่าข้อมูลถูกตัดทอน |
| **`EMPTY_RESULT`** | รัน SQL ผ่านสำเร็จแต่ผลลัพธ์เป็น 0 แถว (ไม่มีข้อมูล) ระบบจะตัดเข้าสถานะนี้เพื่อให้ Frontend แสดงผลเป็นหน้าจอ "Empty State" แทนการส่งไปวาดกราฟ (เพื่อป้องกันข้อผิดพลาดหน้าจอขาว หรือ White Screen of Death) |
| **`CLARIFICATION_NEEDED`** | AI วิเคราะห์แล้วพบว่าคำถามกำกวมเกินกว่าจะดึงข้อมูลได้ โดยระบบจะหยุดการทำงานในรอบนั้น และส่งคำถามกลับไปขอคำชี้แจงจากผู้ใช้ก่อนเริ่มการทำงานรอบใหม่ |
| **`MAX_RETRIES_EXCEEDED`** | AI พยายามแก้ SQL ที่ติด Error ครบ 2 รอบแล้วตามสเปค แต่ก็ยังไม่สามารถรันผ่านได้สำเร็จ ระบบจะหยุดทำงานและแจ้งให้ผู้ใช้ทราบเพื่อปรับปรุง Prompt หรือคำถามใหม่ |
| **`ABORTED_BY_SECURITY`** | ระบบความปลอดภัยหรือ SQL Validator ตรวจจับได้ว่า Query ผิดกฎ (เช่น มีคำสั่งปรับปรุงข้อมูล `INSERT`/`UPDATE` หรือเข้าใช้ข้อมูลนอก Allowlist) ระบบจะหยุดการทำงานทันที บันทึกลง Audit Log และแจ้งเตือนผู้ใช้ |
| **`QUERY_TIMEOUT`** | คำสั่ง SQL ใช้เวลาทำงานกับ Database นานเกินกว่า 15 วินาที ระบบจะตัดการทำงาน (Cancel/Abort) เพื่อประหยัดทรัพยากร และจบในสถานะนี้เพื่อให้ Frontend แสดงผล Timeout Error แยกเฉพาะ (พร้อมให้ผู้ใช้เลือกกรองช่วงข้อมูลให้แคบลง) |
| **`SYSTEM_FAILURE`** | เกิดข้อผิดพลาดเชิงระบบ เช่น Database ล่ม/ปิดบริการ, หรือ API Provider ล่มโดยสิ้นเชิง (ไม่ใช่การ Timeout ของ Query) ระบบจะหยุดการทำงานทันทีและแสดงข้อความแจ้งปัญหาระบบกับผู้ใช้ โดยไม่ต้องให้ LLM พยายามซ่อมแซมคำสั่ง |

---

## สิ่งที่เราไม่ต้องทำเด็ดขาด (Out-of-Scope)

### 1. ไม่สร้างหรือแก้ไขแหล่งข้อมูลลูกค้า
- ไม่แก้ INSERT/UPDATE/DELETE/DROP/ALTER/CREATE/TRUNCATE ใดๆ บน datasource ของลูกค้า
- ไม่บริหารหรือสร้าง Data Warehouse ใหม่ให้ลูกค้า
- ไม่เก็บหรือส่งข้อมูลสำคัญ/PII ไปยัง vector DB หรือ external provider โดยอัตโนมัติ ยกเว้นผ่านนโยบายที่ชัดเจน

### 2. ไม่เปิด self-registration และไม่ให้ user ลงทะเบียนเอง
- ไม่มี public sign-up flow
- ผู้ใช้ต้องถูกสร้างหรือ invite ผ่าน Administrator / Owner เท่านั้น

### 3. ไม่ทำ workflow ที่ไม่ใช่การถามแล้วได้ visualization
- ไม่ทำ feature ที่ไม่จำเป็นต่อ “ถาม → ได้กราฟ / ตาราง / dashboard → แชร์ได้” ในเฟสนี้
- เช่น feature collaboration ขั้นสูง, plugin marketplace, multi-source join, auto drill-down หลายชั้น, scheduled report, alerting threshold ขั้นสูง

### 4. ไม่ทำงาน write-back หรือ interactive data editing
- ไม่รองรับการแก้ไขข้อมูลใน datasource ผ่าน GenBI
- ไม่รองรับการสร้างหรือแก้ไข transactional data ใน external DB

### 5. ไม่ให้ผู้ใช้ทั่วไปเพิ่มหรือลงทะเบียนโมเดลเอง
- ผู้ใช้ทั่วไปไม่สามารถเพิ่มโมเดลหรือ provider ด้วยตนเองได้ เเต่ขึ้นอยู่กับสิทที่ได้รับอนุญาต
- การลงทะเบียนและเปิดใช้โมเดลทำได้เฉพาะโดย Administrator เท่านั้น ผ่าน API/management flow ที่ได้รับอนุญาต
- ไม่พัฒนา AI provider adapter ที่ไม่ใช่ adapter pattern ตามสเปคก่อนหน้า
- ไม่ implement fallback อัตโนมัติไป external provider นอกที่อนุญาต
- ไม่ทำ fine-tuning model เป็น core requirement

### 6. ไม่ทำ public share link ที่ให้สร้าง query ใหม่โดยไม่ login
- public link ต้องเป็น read-only เท่านั้น
- ผู้ดู public link ไม่สามารถใช้ chat หรือสร้าง SQL ใหม่ได้

### 7. ไม่รองรับ multi-source join ข้าม datasource ในเฟสนี้
- รองรับการ query data source เดียวต่อครั้งเท่านั้น
- ถ้ามีการเชื่อมหลาย datasource ให้เลื่อนเป็น Phase 2 หรือ ไม่ทำเลย

### 8. ไม่ทำ backup / restore database ตามโปรดักต์
- ระบบไม่ต้องจัดการ backup/restore สำหรับ data sources ของลูกค้า
- ระบบจะใช้เฉพาะ app DB ของ GenBI และไม่ต้องจัดการ snapshot database ของลูกค้าเอง

### 9. ไม่ทำ offline-first หรือ mobile app native
- ระบบต้องรองรับเว็บบน browser เท่านั้น
- ไม่พัฒนาระบบ native mobile app ในเฟสนี้

### 10. ไม่ทำการวิเคราะห์หรือปรับ model ให้เป็น training pipeline
-ไม่ทำ fine-tuning หรือ training dataset pipeline ที่ใช้ production logs เป็น training data ภายในเฟสนี้

---

## ข้อสรุปรวม

### สรุปว่าเฟสนี้ต้องทำ
- GenBI v1.0 เป็น conversational analytics platform สำหรับ internal user
- ต้องมี Text-to-SQL chat, SQL transparency, chart/dashboard rendering, share, permission control, error handling, SQL safety, caching, admin/monitoring
- ต้องมี architecture ที่แยก frontend / BFF / AI core / datasource adapter / monitoring

### สรุปว่าเฟสนี้ไม่ทำ
- ไม่ทำ write-back / data modification
- ไม่ทำ public query creation ผ่าน public link
- ไม่ทำ self-registration
- ไม่ทำ multi-source join, plugin marketplace, deep alert/reporting, native mobile app
- ไม่ทำ core training/fine-tuning pipeline

เอกสารฉบับนี้ใช้เป็น reference หลักเพื่อป้องกัน scope creep และยึดตามสเปคที่อยู่ใน workspace ทั้งหมด