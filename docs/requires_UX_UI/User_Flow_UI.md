ด้านล่างเป็น **To-Be User Flow / User Journey** สำหรับนำไปสร้าง UX/UI Mockup โดยยึดหลักว่า:

- Administrator เป็นผู้สร้าง User Account
- User สมัครสมาชิกเองไม่ได้
- `Owner`, `Editor`, `Viewer` เป็น Permission ของ Workspace/Dashboard
- ระบบรองรับ Local LLM และ External AI Provider แบบ BYOK
- Datasource เชื่อมต่อแบบ Read-only
- SQL ต้องผ่าน Permission และ Safety Validation ก่อนรัน

# 1. Administrator Flow

## 1.1 Administrator Login

```text
[เปิดระบบ GenBI]
      ↓
[กรอก Email และ Password]
      ↓
[ตรวจสอบข้อมูลเข้าสู่ระบบ]
      ├─ ไม่ถูกต้อง → [แสดงข้อผิดพลาด] → [ลองใหม่]
      ├─ Account ถูกระงับ → [Access Denied]
      ├─ Session หมดอายุ → [กลับหน้า Login]
      └─ สำเร็จ → [Admin Dashboard]
```

## 1.2 Admin Dashboard และ Monitoring

```text
[Admin Dashboard]
      ↓
[ดูภาพรวมระบบ]
      ├─ จำนวน User และ Active User
      ├─ จำนวน Query และ Dashboard
      ├─ LLM Usage และ Latency
      ├─ Query Success/Error Rate
      ├─ Datasource Status
      ├─ Model Serving Status
      ├─ Retrieval/Qdrant Status
      └─ Security/Audit Alerts
```

Admin สามารถเลือกดูรายละเอียดตาม User, Datasource, Model, วันที่ และสถานะได้

## 1.3 User Account Management

```text
[เปิด User Management]
      ↓
[ดูรายการ User]
      ├─ ค้นหา/กรอง User
      ├─ ดูรายละเอียด User
      ├─ สร้าง User Account
      ├─ แก้ไขข้อมูล User
      ├─ Reset Password
      ├─ Activate/Deactivate Account
      ├─ Revoke Session
      └─ ตรวจสอบ Usage และ Audit History
```

### Create User Flow

```text
[กด Create User]
      ↓
[กรอกชื่อ, Email, Initial Role และข้อมูลที่จำเป็น]
      ↓
[ตรวจสอบข้อมูล]
      ├─ Email ซ้ำ → [แสดงข้อผิดพลาด]
      ├─ ข้อมูลไม่ครบ → [ระบุ Field ที่ต้องแก้]
      └─ ถูกต้อง → [สร้าง Account]
                       ↓
              [กำหนด Temporary Password]
                       ↓
              [แจ้งข้อมูลให้ User ตามช่องทางองค์กร]
```

## 1.4 Datasource Management

```text
[เปิด Datasource Management]
      ↓
[เพิ่ม Datasource]
      ↓
[เลือกประเภท]
      ├─ PostgreSQL
      ├─ Data Warehouse
      ├─ Snowflake
      └─ BigQuery/Connector ที่รองรับ
      ↓
[กรอก Connection Configuration]
      ↓
[Test Connection]
      ├─ ไม่สำเร็จ → [แสดงสาเหตุและวิธีแก้]
      └─ สำเร็จ → [ตรวจสอบ Read-only Credential]
                       ↓
               [Introspect Schema]
                       ↓
         [เลือก Schema/Table/Column ที่อนุญาต]
                       ↓
              [กำหนด PII Policy]
                       ↓
                 [บันทึก Datasource]
```

Admin สามารถแก้ไข ปิดใช้งาน Refresh Schema หรือลบ Datasource ได้

## 1.5 Model และ AI Provider Management

```text
[เปิด Model Management]
      ↓
[เลือกเพิ่ม Model/Provider]
      ├─ Local LLM
      │    ├─ กำหนด Model Name
      │    ├─ Runtime Endpoint
      │    ├─ Context Length
      │    └─ Test Model
      │
      └─ External AI Provider
           ├─ เลือก Provider Adapter
           ├─ ระบุ Base URL
           ├─ ระบุ Model Name
           ├─ เพิ่ม API Key
           └─ Test Connection
      ↓
[กำหนดว่า User/Workspace ใดใช้งานได้]
      ↓
[Enable Model]
```

กรณี BYOK ระบบต้องซ่อน API Key และแสดงเฉพาะสถานะ Credential

## 1.6 Knowledge Ingestion Management

```text
[เปิด Knowledge/Catalog Management]
      ↓
[เลือก Datasource]
      ↓
[นำเข้า Knowledge]
            ├─ Database Schema
            ├─ Table/Column Description
            ├─ Business Glossary
            ├─ Metric Definition
            ├─ Join Relationship
            ├─ Verified  SQL Example
            └─ เอกสารที่ได้รับอนุมัติ
            ↓
[Normalize และ Validate]
      ↓
[Chunk Documents]
      ↓
[สร้าง Dense/Sparse Vector]
      ↓
[Index เข้า Qdrant]
      ├─ สำเร็จ → [แสดง Version และจำนวน Documents]
      └─ ไม่สำเร็จ → [แสดง Error/Retry]
```

Admin สามารถ Re-index, Update, Remove และดูประวัติ Version ได้

## 1.7 Audit และ Security Monitoring

```text
[เปิด Audit Logs]
      ↓
[กรองตาม User/Datasource/Action/Date/Status]
      ↓
[ดูรายละเอียด Event]
      ├─ Login/Login Failure
      ├─ Generated SQL
      ├─ Query Execution
      ├─ Permission Denied
      ├─ Dashboard Sharing
      ├─ Model/API Usage
      └─ Configuration Changes
```

# 2. User Flow

## 2.1 User Login

```text
[เปิด GenBI]
      ↓
[กรอก Email และ Password]
      ↓
[ตรวจสอบ Account]
      ├─ Login ไม่สำเร็จ → [แสดงข้อผิดพลาด]
      ├─ Account ถูกปิด → [ติดต่อ Administrator]
      ├─ Temporary Password → [ตั้ง Password ใหม่]
      └─ สำเร็จ → [User Home/Conversation Workspace]
```

## 2.2 เริ่มถามข้อมูล

```text
[User Home]
      ↓
[เลือก Workspace]
      ↓
[เลือก Datasource ที่ได้รับอนุญาต]
      ↓
[เลือก LLM ที่ได้รับอนุญาต]
      ↓
[เลือก Conversation เดิม หรือ New Conversation]
      ↓
[พิมพ์คำถามภาษาไทย/อังกฤษ]
      ↓
[กดส่งคำถาม]
```

## 2.3 Agentic RAG และ Text-to-SQL Flow

```text
[รับคำถาม]
      ↓
[ตรวจ Permission]
      ├─ ไม่ผ่าน → [Access Denied]
      └─ ผ่าน
           ↓
[วิเคราะห์ Intent และ Conversation Context]
           ↓
[คำถามชัดเจนหรือไม่?]
      ├─ ไม่ชัดเจน → [ถามคำถามกลับ] → [User ตอบเพิ่มเติม]
      └─ ชัดเจน
           ↓
[Hybrid Retrieval]
      ├─ Dense Search
      ├─ Sparse BM25
      ├─ Metadata Filter
      ├─ RRF
      └─ Reranking
           ↓
[แสดง Agent Progress]
      ↓
[Generate SQL]
      ↓
[SQL Safety Validation]
      ├─ ตรวจ SQL Syntax/AST
      ├─ SELECT-only
      ├─ Schema/Table/Column Allowlist
      ├─ PII Policy
      ├─ Row-level Policy
      ├─ LIMIT
      └─ Query Complexity
```

### SQL Validation Decision

```text
[SQL ผ่าน Validation หรือไม่?]
      ├─ ไม่ผ่าน
      │    ↓
      │ [Repair SQL แบบจำกัดรอบ]
      │    ├─ ซ่อมสำเร็จ → [Validate ใหม่]
      │    └─ ยังไม่สำเร็จ → [แสดง Error และข้อแนะนำ]
      │
      └─ ผ่าน
           ↓
     [แสดง SQL Preview/Assumptions/Warnings]
           ↓
     [Execute Read-only Query]
```

## 2.4 Query Execution Flow

```text
[Execute Query]
      ↓
[ตรวจ Cache]
      ├─ พบ Cache และยังไม่หมดอายุ → [ใช้ Cached Result]
      └─ ไม่พบ/หมดอายุ → [Run Query กับ Datasource]
                              ↓
                       [Query สำเร็จหรือไม่?]
                      ├─ Timeout → [ยกเลิก Query/Retry]
                      ├─ Permission Error → [Access Denied]
                      ├─ Database Error → [Repair แบบจำกัดรอบ]
                      ├─ User Cancel → [Cancelled State]
                      └─ สำเร็จ → [Normalize Result]
```

## 2.5 Result และ Chart Generation

```text
[ได้รับ Query Result]
      ↓
[วิเคราะห์ Column Type/Cardinality/Time-series]
      ↓
[เลือก Visualization]
      ├─ KPI
      ├─ Line Chart
      ├─ Bar Chart
      ├─ Pie Chart
      ├─ Scatter Plot
      └─ Table
      ↓
[Generate DashboardSpec]
      ↓
[Validate Chart กับ Result Fields]
      ↓
[แสดง Answer + Chart + Raw Data + SQL]
```

ผู้ใช้สามารถ:

```text
├─ ดู SQL
├─ ดู Assumptions และ Warning
├─ ดู Retrieved Context
├─ สลับ Chart Type
├─ ดู Raw Data
├─ Export ข้อมูล
├─ ถามคำถามต่อ
├─ Regenerate
└─ Pin ลง Dashboard
```

## 2.6 Follow-up Question Flow

```text
[User ถามคำถามต่อ]
      ↓
[ระบบอ่าน Conversation Context]
      ↓
[เชื่อมคำว่า “อันเดิม”, “แยกตาม Region”, “เฉพาะปีนี้”]
      ↓
[แสดงการตีความคำถาม]
      ↓
[Retrieve → Generate SQL → Validate → Execute → Visualize]
```

ผู้ใช้ต้องสามารถเริ่ม New Conversation หรือย้อนกลับไปดู Conversation เดิมได้

# 3. Dashboard Owner Flow

## 3.1 Pin Chart to Dashboard

```text
[กด Pin to Dashboard]
      ↓
[เลือก Dashboard]
      ├─ Dashboard เดิม
      └─ Create New Dashboard
             ↓
       [กรอกชื่อ/คำอธิบาย]
      ↓
[เลือกตำแหน่ง Widget]
      ↓
[บันทึก]
      ↓
[แสดง Success และลิงก์ไป Dashboard]
```

## 3.2 Dashboard Editing

```text
[เปิด Dashboard]
      ↓
[ตรวจ Permission]
      ├─ Owner → แก้ไขและจัดการสิทธิ์ได้
      ├─ Editor → แก้ไขเนื้อหาได้
      └─ Viewer → ดูได้อย่างเดียว
      ↓
[เข้าสู่ Edit Mode]
      ├─ เพิ่ม Widget
      ├─ ลบ Widget
      ├─ Resize/Drag Widget
      ├─ เปลี่ยน Chart Type
      ├─ แก้ Title/Description
      ├─ เพิ่ม Filter
      ├─ ตั้ง Refresh Interval
      └─ Preview Dashboard
      ↓
[Save Changes]
      ├─ สำเร็จ → [แสดง Updated Time]
      └─ Conflict → [Reload/Merge/Cancel]
```

# 4. Dashboard Sharing Flow

## 4.1 Permission-based Sharing

```text
[Owner กด Share]
      ↓
[เลือก Permission-based]
      ↓
[ค้นหา User ที่ Administrator สร้างไว้]
      ↓
[กำหนด Permission]
      ├─ Editor
      └─ Viewer
      ↓
[บันทึก Permission]
      ↓
[ระบบสร้าง Activity/Audit Event]
```

Owner สามารถเปลี่ยน Permission หรือ Remove Access ได้

## 4.2 Public Link Sharing

```text
[Owner กด Share]
      ↓
[เลือก Public Link]
      ↓
[กำหนดเงื่อนไข]
      ├─ Expiration Date
      ├─ Allow/Disable Export
      └─ Refresh Policy
      ↓
[Generate Share Link]
      ↓
[Copy Link]
```

Owner สามารถ Revoke หรือ Regenerate Link ได้

## 4.3 Viewer Journey

```text
[Viewer เปิด Dashboard]
      ↓
[ตรวจ Permission/Share Token]
      ├─ ไม่มีสิทธิ์ → [Access Denied]
      ├─ Link หมดอายุ → [Link Expired]
      ├─ Link ถูกเพิกถอน → [Link Revoked]
      └─ ผ่าน → [เปิด Read-only Dashboard]
                       ↓
                  [Filter/Refresh/View]
```

Viewer แก้ไข Layout, SQL, Widget และ Permission ไม่ได้

# 5. Dashboard Refresh Flow

```text
[เปิด Dashboard]
      ↓
[ตรวจ Cached Result]
      ↓
[แสดง Last Updated]
      ↓
[ถึง Auto-refresh Interval หรือไม่?]
      ├─ ยังไม่ถึง → [ใช้ข้อมูลปัจจุบัน]
      └─ ถึง → [Refresh Query]
                   ↓
             [Refresh สำเร็จหรือไม่?]
             ├─ สำเร็จ → [อัปเดต Chart/Last Updated]
             └─ ไม่สำเร็จ → [แสดง Stale Data + Retry]
```

Manual Refresh:

```text
[User กด Refresh]
      ↓
[Bypass Cache]
      ↓
[Run Query ใหม่]
      ├─ สำเร็จ → [อัปเดต Dashboard]
      └─ ไม่สำเร็จ → [คงข้อมูลเดิมและแสดง Error]
```

# 6. External AI Provider BYOK Flow

```text
[User เปิด Model Settings]
      ↓
[เลือก Add External Provider]
      ↓
[เลือก Provider Adapter]
      ↓
[กรอก Base URL, Model และ API Key]
      ↓
[Test Connection]
      ├─ ไม่สำเร็จ → [แสดง Error]
      └─ สำเร็จ → [เข้ารหัสและบันทึก Credential]
                       ↓
                 [เลือก Model สำหรับใช้งาน]
```

User สามารถ Update, Disable หรือลบ Credential ของตนเองได้ แต่ไม่สามารถดู API Key ฉบับเต็มหลังบันทึก

# 7. Scheduled Report และ Alert Flow

หาก Feature นี้อยู่ใน MVP:

```text
[Owner เปิด Dashboard Settings]
      ↓
[เลือก Schedule/Alert]
      ├─ ตั้งเวลาส่ง Report
      ├─ เลือก Email/Slack
      ├─ เลือกรูปแบบไฟล์
      └─ กำหนดเงื่อนไข Alert
      ↓
[บันทึก]
      ↓
[ระบบรันตาม Schedule]
      ├─ สำเร็จ → [ส่ง Report/Notification]
      └─ ไม่สำเร็จ → [Retry + แจ้ง Owner]
```

# 8. หน้าจอที่ต้องทำ Mockup

## Administrator

1. Admin Login
2. Admin Dashboard
3. User List
4. Create/Edit User
5. User Detail และ Usage
6. Datasource List
7. Add/Edit Datasource
8. Schema/Table/Column Permission
9. Model/Provider List
10. Add Local Model
11. Add External Provider
12. Knowledge Catalog
13. Ingestion/Re-index Status
14. Platform Monitoring
15. Audit Logs
16. System Settings

## User

1. Login
2. First-password Change
3. Conversation Home
4. New Conversation
5. Agent Processing/Progress
6. Clarification Question
7. SQL Preview
8. Query Result และ Chart
9. Raw Data Table
10. Conversation History
11. Dashboard List
12. Create Dashboard
13. Dashboard View
14. Dashboard Edit Mode
15. Widget/Chart Editor
16. Dashboard Filters
17. Share Modal
18. Permission Management
19. Public Link Settings
20. Model Selection
21. External Provider/BYOK Settings
22. Profile/Session Settings
23. Access Denied
24. Query Error/Timeout
25. Empty/Loading/Stale Data States

# 9. จุดที่ต้องยืนยันก่อนทำ Mockup

1. User สามารถเพิ่ม BYOK เอง หรือ Administrator เพิ่มให้เท่านั้น
2. Owner สร้าง Workspace เองได้หรือ Administrator ต้องสร้าง
3. Viewer สามารถ Export ข้อมูลได้หรือไม่
4. SQL ต้องให้ User กดยืนยันก่อนรัน หรือแสดงเพื่อความโปร่งใสเท่านั้น
5. Public Link ต้องรองรับ Password หรือไม่
6. Scheduled Report, Alert, CDC/Webhook และ Custom Chart Plugin ยังคงอยู่ใน MVP หรือไม่
7. Row-level Security ใช้นโยบายจาก Datasource หรือกำหนดเพิ่มใน GenBI
8. Google OAuth/Company SSO ยังเป็น Requirement หรือใช้ Email/Password เท่านั้น