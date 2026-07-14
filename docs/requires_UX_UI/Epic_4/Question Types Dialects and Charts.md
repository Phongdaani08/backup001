# Specification: Supported Question Types, SQL Dialects, and Charts (Epic 4)

เอกสารนี้กำหนดมาตรฐานการทำงานร่วมกันระหว่างทีม AI Backend, Frontend และ QA (Tester) เพื่อให้เข้าใจขอบเขตของประเภทคำถามที่ระบบรองรับ (Question Types) รูปแบบสำเนียงฐานข้อมูล (SQL Dialects) และการเลือกแสดงผลกราฟ (Dashboard & Chart Types) ได้อย่างถูกต้องตรงกัน

---

## 📁 1. วัตถุประสงค์ในการกำหนดสเปก (3 ข้อหลัก)

1. **ป้องกัน AI หลอน (Hallucination Prevention)**: ขีดเส้นแบ่งชัดเจนว่า AI ทำอะไรได้ (ดึงข้อมูลประวัติศาสตร์และการคำนวณพื้นฐาน) และทำอะไรไม่ได้ (การพยากรณ์อนาคตหรือการเดาสุ่มตัวเลข) เพื่อป้องกันข้อมูลที่คลาดเคลื่อนไปถึงมือผู้บริหาร
2. **ป้องกันระบบพัง (Execution Stability)**: มั่นใจว่าคำสั่ง SQL ที่สร้างขึ้นจะสามารถนำไปรันบนฐานข้อมูลปลายทางได้โดยไม่เกิด Syntax Error จากการใช้สำเนียง (Dialect) ผิดประเภท
3. **ป้องกัน UI พัง (UI/UX Integrity)**: ช่วยให้ทีม Frontend สามารถเขียน Logic ในการประมวลผลข้อมูลและเลือกกราฟได้อย่างปลอดภัย ไม่เกิดหน้าจอขาว (White Screen of Death) หรือกราฟขัดข้อง

---

## 👥 2. กลุ่มเป้าหมายของเอกสาร (Audience)

* **ทีม AI (Backend Developer)**: ใช้ในการปรับแต่ง System Prompt สำหรับควบคุมพฤติกรรม LLM และการตั้งค่า [SQLGlot](https://github.com/tobymao/sqlglot) เพื่อตรวจสอบและแปลงสำเนียง SQL ให้เข้ากับฐานข้อมูลปลายทาง
* **ทีม Frontend (Next.js Developer)**: ใช้สำหรับเขียน Logic ในการประเมินประเภทข้อมูล (Data Type), มิติข้อมูล (Dimension/Measure) และการกระจายตัว (Cardinality) เพื่อเลือกประเภทกราฟจาก [Recharts](https://recharts.org) หรือ [ECharts](https://echarts.apache.org) ให้เหมาะสมแบบอัตโนมัติ
* **ทีม QA (Tester)**: ใช้เป็นมาตรฐาน (Acceptance Criteria) ในการออกแบบ Test Cases และตรวจสอบระบบว่าระบบต้องรันคำถามประเภทใดผ่าน และปฏิเสธคำถามประเภทใดตามเงื่อนไขที่กำหนด

---

## 💬 3. Supported Question Types (ประเภทคำถามที่รองรับ)

ตามข้อกำหนดใน [requirements_baseline.md](file:///C:/Users/admin/Downloads/requires_UX_UI/requirements_baseline.md) และการประมวลผลผ่าน LangGraph Pipeline ขอบเขตของคำถามถูกกำหนดไว้ดังนี้:

### 3.1 สิ่งที่รองรับ (In-Scope)
* **Single Source Aggregation & Filtering**: คำถามดึงข้อมูลเชิงลึกจาก Datasource เดียวต่อครั้ง เช่น *"ยอดขายแยกตามรายภาคในเดือนนี้"* หรือ *"ขอดูข้อมูลลูกค้า 10 รายแรกที่มียอดสั่งซื้อสูงสุด"*
* **Multi-turn / Contextual Conversations**: คำถามต่อเนื่องที่อ้างอิงจากบทสนทนาก่อนหน้า เช่น *"แล้วถ้าเทียบกับปีที่แล้วล่ะ?"* หรือ *"เฉพาะในเขตกรุงเทพฯ"* โดยใช้ระบบ Context Manager ใน LangGraph
* **Business Metrics Queries**: คำถามที่อิงกับตัวชี้วัดทางธุรกิจที่ถูกนิยามไว้ใน Semantic Layer (เช่น Gross Margin, Active Users, Revenue)
* **Multi-table Joins (จำกัด)**: คำถามดึงข้อมูลที่มีการ Join ตารางที่ได้รับการอนุญาตและนิยามไว้ใน Semantic Layer ล่วงหน้า (จำกัดการ Join ไม่เกิน 3 ตาราง เพื่อรักษาความเร็ว Time-to-Insight)

### 3.2 สิ่งที่ไม่รองรับ (Out-of-Scope)
* **Cross-source / Multi-source Queries**: คำถามที่ต้องการให้ดึงข้อมูลเชื่อมโยงกันข้าม Database Connector (เช่น นำยอดขายใน BigQuery ไป Join กับข้อมูลใน PostgreSQL)
* **Predictive / Forecasting Questions**: คำถามประเภททำนายอนาคตหรือคำนวณสิ่งที่ไม่มีข้อมูลดิบรองรับ เช่น *"แนวโน้มยอดขายในอีก 6 เดือนข้างหน้าจะเป็นอย่างไร"* หรือ *"คิดว่าสินค้าชิ้นไหนจะฮิตในเดือนหน้า"* (ระบบจะทำการแจ้งเตือนผู้ใช้ตรงๆ และไม่แสดงตัวเลขที่สุ่มขึ้นมา)
* **Write/Modify Operations (DML/DDL)**: คำถามหรือคำสั่งที่พยายามแก้ไข ดรอป หรือแทรกข้อมูล (เช่น *"ลบแถวที่ยอดขายเป็น 0 ออกให้หน่อย"*) ซึ่งจะถูกบล็อกทันทีที่ Parser และ SQL Validation Layer
* **Complex Multi-level Drill-down**: การคลิกจุดบนกราฟเพื่อเจาะลึกวิเคราะห์ข้อมูลต่อเนื่องหลายระดับในเฟสแรก (ถูกย้ายไป Phase 2+) (ไม่เเน่ใจ  ต้องทวนเอกสาร อีกที)

---

## 🗄️ 4. SQL Dialects (ไวยากรณ์เฉพาะของแต่ละ Database)

ระบบ GenBI รองรับการเชื่อมต่อกับแหล่งข้อมูลหลากหลายค่าย เพื่อให้การแปลงและตรวจสอบคำสั่ง SQL มีเสถียรภาพและปลอดภัยสูงสุด ระบบจะนำชุดไวยากรณ์ที่สร้างจาก LLM เข้าสู่กระบวนการตรวจสอบและแปลงโครงสร้าง AST (Abstract Syntax Tree) ผ่าน **SQLGlot Parser Engine** ก่อนส่งไปรันบนฐานข้อมูลปลายทางแบบ Read-only ดังแผนภาพต่อไปนี้:

```mermaid
graph TD
    A[LLM Generated SQL] --> B[SQLGlot Parsing]
    B --> C{Parse AST Success?}
    C -- "No (Syntax Error)" --> D[Abort & Return Syntax Error State]
    C -- "Yes" --> E[AST Validation Layer]
    E --> F{Read-Only Check?}
    F -- "Contains DML/DDL (Forbidden)" --> G[Abort & Block Security Violation]
    F -- "SELECT Only" --> H{Schema Validation?}
    H -- "Invalid Table/Column" --> I[Abort & Return Schema Mismatch]
    H -- "Valid Schema" --> J{Dialect Translation?}
    J --> K[Execute Target Database]
```

---

### 4.1 ตารางคุณสมบัติ SQL ที่ระบบอนุญาต (Supported SQL Features)

ตารางนี้ระบุคุณสมบัติ SQL ที่ AI สามารถใช้ และนโยบายที่ทีมพัฒนาและ QA ใช้ในการตรวจวัด:

| SQL Feature | PostgreSQL Policy | Snowflake Policy | BigQuery Policy | Description / Validation Rule |
| :--- | :--- | :--- | :--- | :--- |
| **LIMIT** | ✅ Required | ✅ Required | ✅ Required | ต้องใส่ LIMIT เสมอเพื่อป้องกันข้อมูลล้นระบบ (Default Max 100 แถว) |
| **OFFSET** | ✅ Allowed | ✅ Allowed | ✅ Allowed | อนุญาตให้ใช้สำหรับการทำ Pagination บนหน้า UI |
| **FETCH FIRST** | ⚠️ Avoid | ⚠️ Avoid | ⚠️ Avoid | หลีกเลี่ยงการใช้คำสั่งนี้ ให้ใช้ `LIMIT` แทน เพื่อความเป็นมาตรฐานเดียวกัน |
| **SELECT \*** | ⚠️ Avoid | ⚠️ Avoid | ⚠️ Avoid | หลีกเลี่ยง — บังคับให้ระบุคอลัมน์จาก Semantic Catalog หรือให้มีขั้นตอน “expand & whitelist” ก่อนรัน |
| **JOIN** | ✅ Allowed | ✅ Allowed | ✅ Allowed | อนุญาตเฉพาะตารางที่มีความสัมพันธ์ใน Schema Catalog (จำกัดไม่เกิน 3 Joins) |
| **GROUP BY / HAVING**| ✅ Supported | ✅ Supported | ✅ Supported | รองรับการทำ Aggregate และคัดกรองข้อมูล |
| **CTE (WITH)** | ✅ Preferred | ✅ Preferred | ✅ Preferred | แนะนำให้ใช้ในการแยก Logic เป็นขั้นบันไดเพื่อช่วยให้อ่านและดีบั๊กง่ายขึ้น |
| **Window Functions** | ✅ Supported | ✅ Supported | ✅ Supported | รองรับ ROW_NUMBER, RANK, SUM OVER สำหรับการวิเคราะห์จัดลำดับ |
| **JSON Querying** | ✅ Supported | ✅ Supported | ✅ Supported | รองรับการเข้าถึงฟิลด์ JSON/Variant ตามรูปแบบของแต่ละ Dialect |
| **ARRAY Querying** | ✅ Supported | ✅ Supported | ✅ Supported | รองรับการคลี่และทำงานร่วมกับข้อมูลอาร์เรย์ (ANY, UNNEST, FLATTEN) |

---

### 4.2 ตารางคำสั่งที่ห้ามสร้างเด็ดขาด (Forbidden / Unsupported SQL)

คำสั่งเหล่านี้จะถูกบล็อกในระดับ SQLGlot AST Parser ทันที และระบบจะไม่ส่งไปประมวลผลบนฐานข้อมูลเด็ดขาด:

| SQL Feature / Command | Classification | Severity / Enforcement | Reason & Policy |
| :--- | :--- | :--- | :--- |
| **INSERT / UPDATE / DELETE** | 🚫 Forbidden | CRITICAL Block (AST Reject) | ระบบ GenBI กำหนดสิทธิ์เป็น Read-only เท่านั้น ห้ามแก้ไขข้อมูล |
| **RETURNING** | 🚫 Forbidden | CRITICAL Block (AST Reject) | เป็นส่วนหนึ่งของคำสั่ง DML แก้ไขข้อมูล ซึ่งไม่ได้รับอนุญาตในระบบนี้ |
| **DROP / ALTER / CREATE** | 🚫 Forbidden | CRITICAL Block (AST Reject) | ห้ามประมวลผลคำสั่งเปลี่ยนแปลงโครงสร้าง Schema (DDL) ทุกชนิด |
| **TRUNCATE** | 🚫 Forbidden | CRITICAL Block (AST Reject) | ห้ามใช้คำสั่งล้างข้อมูลในตารางเด็ดขาด |
| **MERGE** | 🚫 Forbidden | CRITICAL Block (AST Reject) | ห้ามใช้คำสั่งประสานข้อมูลเข้าฐานข้อมูล |
| **WITH RECURSIVE (Recursive CTE)**| 🚫 Unsupported | High Warn (LLM Rules Block) | บล็อกการใช้เพื่อป้องกันปัญหา Infinite Execution Loop และ Resource Exhaustion |
| **User Defined Functions (UDF)**| 🚫 Unsupported | High Warn (AST Filter) | บล็อกเพื่อป้องกันการแอบรันคำสั่งอันตราย (Arbitrary Code Execution) บน DB |
| **R / Python Integration** | 🚫 Forbidden | SQL Parser Block | ห้ามใช้งานโมดูลภาษาภายนอกผ่าน SQL adapter เพื่อความปลอดภัย |

---

### 4.3 ตารางเปรียบเทียบความแตกต่างทางไวยากรณ์ (Dialect Differences)

ข้อกำหนดสำคัญสำหรับทีม QA และ Backend ในการเปรียบเทียบการสร้างคำสั่ง SQL ของระบบ:

| คุณลักษณะไวยากรณ์ | PostgreSQL | Snowflake | BigQuery |
| :--- | :--- | :--- | :--- |
| **LIMIT Syntax** | `LIMIT <N>` | `LIMIT <N>` | `LIMIT <N>` |
| **Identifier Casing** | Case-sensitive เฉพาะตอนใส่ฟันหนู คู่ | จะถูกแปลงเป็นตัวพิมพ์ใหญ่ ยกเว้นใส่ฟันหนูคู่ | Case-sensitive และรักษารูปแบบเดิมไว้ |
| **Quoting Character** | Double Quotes (`"`) | Double Quotes (`"`) | Backticks (`) |
| **JSON Access** | Operator (`->`, `->>`, `#>`) | Colon path (`col:field`) | Function (`JSON_VALUE`, `JSON_QUERY`) |
| **Array Expansion** | `ANY` operator หรือ Indexing | `FLATTEN` table function | `UNNEST` ในระดับ FROM clause |
| **Type Casting** | `CAST(x AS type)` หรือ `x::type` | `TRY_CAST(x AS type)` หรือ `CAST` | `SAFE_CAST(x AS type)` หรือ `CAST` |
| **Integer Division** | ปัดเศษทศนิยมทิ้ง ต้อง Cast เป็น Float | รักษาทศนิยมให้อัตโนมัติ | รักษาทศนิยมให้อัตโนมัติ (แนะนำใช้ `SAFE_DIVIDE`) |
| **Date Truncation** | `DATE_TRUNC('month', col)` | `DATE_TRUNC('MONTH', col)` | `DATE_TRUNC(col, MONTH)` |
| **String Match** | `ILIKE` (Case-insensitive) | `ILIKE` (Case-insensitive) | `REGEXP_CONTAINS` หรือใช้ `UPPER` ช่วย |
| **Null Handler** | `COALESCE(x, y)` | `COALESCE(x, y)` หรือ `IFNULL(x, y)` | `IFNULL(x, y)` หรือ `COALESCE(x, y)` |

---

### 4.4 AI Validation Rules (กฎการตรวจสอบและสร้างของระบบ)

กฎเหล็ก 6 ข้อที่ต้องบรรจุลงใน System Prompt ของ LLM และกลไกการ Validate เสมอ:

1. **Always LIMIT**: บังคับใส่ `LIMIT 100` ในประโยคคิวรีหลักเสมอ หาก LLM ไม่ใส่ ระบบจะทำการ Append ต่อท้ายให้อัตโนมัติในระดับ AST
2. **Never SELECT ***: ห้ามใช้เครื่องหมาย Wildcard `*` ในการดึงข้อมูล ให้เลือกดึงเฉพาะฟิลด์ที่จำเป็นต่อการวาดกราฟหรือแสดงผลรายงานเท่านั้น
3. **Always Read-only**: ระบบ Adapter บังคับตั้งค่า Driver Connection เป็น Read-only และมีการสแกนหา keyword ใน AST เพื่อสกัดคำสั่งเขียน/แก้ไข
4. **Always Schema Validation**: คอลัมน์และตารางในคิวรี SQL ต้องตรวจสอบชื่อกับ Metadata Store ของระบบก่อนนำไปรันจริงเพื่อป้องกัน Database Error
5. **Always SQLGlot Parse**: คิวรีจาก LLM ทุกอันต้องรันผ่าน parser เพื่อทดสอบโครงสร้างทางไวยากรณ์ (Syntax check) ก่อนนำไป Execute
6. **Always Permission Check**: ก่อนการแปลงโครงสร้าง ระบบจะทำการกรอง (Filter) ชุดข้อมูลตาม Role Permission Matrix ใน Epic 4 ก่อนส่งโครงสร้างตารางไปให้ LLM รู้จัก

---

### 4.5 PostgreSQL Dialect Specification

* **Identifier Rules**: ชื่อตารางและคอลัมน์เป็น Case-insensitive ยกเว้นเมื่อหุ้มด้วยเครื่องหมาย Double Quotes (`"`) ดังนั้น AI จะต้องเขียนคิวรีเป็นพิมพ์เล็กทั้งหมด และใช้ Quotes เฉพาะเมื่อต้องการตรงตาม Schema ที่บันทึกไว้หรือต้องการเลี่ยง Reserved Keywords เช่น `"user"`
* **Function Rules**: ฟังก์ชันที่ประมวลผลข้อความแบบ Case-insensitive ให้ใช้ `ILIKE` แทนการใช้ `LIKE` ร่วมกับ `LOWER()` เพื่อประสิทธิภาพในการรัน
* **Date Rules**:
  * การตัดช่วงเวลา (Date Truncation) ให้ใช้ฟังก์ชัน `DATE_TRUNC('month', created_at)` เท่านั้น (หน่วยเวลาต้องหุ้มด้วยโควทเดี่ยวพิมพ์เล็ก)
  * การคำนวณวันให้ใช้ `INTERVAL` เช่น `created_at - INTERVAL '7 days'`
* **JSON Rules**: การดึงค่าฟิลด์ JSON/JSONB ให้ใช้ Operator `->>` (Text Output) เป็นหลัก เช่น `metadata->>'channel'` เพื่อนำมาเปรียบเทียบใน WHERE Clause
* **Type Casting Rules**: การหารเลขจำนวนเต็ม (Integer Division) ต้องทำการ Cast เสมอเพื่อป้องกันเศษทศนิยมหายไป เช่น `CAST(sales AS float) / target`
* **NULL Rules**: ห้ามเปรียบเทียบค่า Null ด้วยเครื่องหมายเท่ากับ (เช่น `= NULL`) ให้ใช้ไวยากรณ์มาตรฐาน `IS NULL` หรือ `IS NOT NULL` เท่านั้น
* **Window Function Rules**: รองรับฟังก์ชันหน้าต่าง แต่การดึงข้อมูลจัดลำดับยอดสูงสุดจะต้องมี `ORDER BY` ประกอบใน `OVER()` ทุกครั้ง
* **Unsupported Features**:
  * ห้ามรันคำสั่งแก้ไขข้อมูลแบบมี `RETURNING`
  * ไม่รองรับ Recursive CTE (`WITH RECURSIVE`) ทุกกรณี
* **Prompt Rules**: "Generate standard, SELECT-only PostgreSQL queries. Use lower case for tables and columns unless quoted. For date trunc, use single-quoted lowercase units. Always cast divisions explicitly to float."
* **Validation Rules**: Backend รันคิวรีผ่าน SQLGlot Parser โดยระบุ `dialect='postgres'` และตรวจสอบว่าไม่มีการดัดแปลงฐานข้อมูล

---

### 4.6 Snowflake Dialect Specification

* **Identifier Rules**: โดยค่าเริ่มต้น Snowflake จะแปลงตารางและคอลัมน์ที่ไม่ได้ระบุ Quote ให้เป็นตัวพิมพ์ใหญ่ทั้งหมด (Uppercase) ดังนั้น LLM ต้องไม่หุ้ม Quote หากตารางเป็นตัวพิมพ์ใหญ่ตามปกติ หรือใช้ double quotes `"identifier"` เมื่อต้องรักษารูปแบบ Case-sensitive
* **Function Rules**: ใช้ประโยชน์จากฟังก์ชันพิเศษในการเขียน SQL เช่น `IFNULL` สำหรับแปลงค่า null และ `ILIKE` สำหรับเปรียบเทียบข้อความแบบ case-insensitive
* **Date Rules**:
  * การตัดช่วงเวลาให้ใช้ฟังก์ชัน `DATE_TRUNC('MONTH', created_at)` (หน่วยเวลาต้องเป็นตัวพิมพ์ใหญ่หุ้มด้วยโควทเดี่ยว)
  * การคำนวณบวก/ลบวันและวิเคราะห์ความต่าง ให้ใช้ `DATEADD` และ `DATEDIFF`
* **Semi-Structured Rules**: คอลัมน์ประเภท `VARIANT` ให้ดึงค่าด้วยวิธี Colon path syntax เช่น `col:user:id` และทำการ Cast ประเภทข้อมูลปลายทางให้ชัดเจน เช่น `col:user:id::string`
* **Type Conversion Rules**: ใช้ฟังก์ชัน `TRY_CAST` แทน `CAST` เสมอในส่วนที่สุ่มเสี่ยงเกิดข้อผิดพลาดในการแปลงข้อมูล (เช่น การแปลง String แปลกๆ ไปเป็น ตัวเลข) ป้องกันคิวรีล่มกลางคัน
* **Window Rules**: ในกรณีวิเคราะห์กลุ่มข้อมูลแล้วคัดกรองอันดับ (เช่น ดึงอันดับ 1 ของแต่ละประเภท) แนะนำให้ใช้คีย์เวิร์ด `QUALIFY` เช่น `QUALIFY ROW_NUMBER() OVER (PARTITION BY cat ORDER BY val DESC) = 1` แทนการใช้ subquery เพื่อลดภาระการประมวลผล
* **Unsupported Features**:
  * ไม่รองรับคำสั่งจัดการเครื่องมือแอดมิน เช่น `CLONE`, `RESULT_SCAN`, หรือการทำงานระดับ DDL
* **Prompt Rules**: "Generate Snowflake SQL. Identifiers default to uppercase. Use colon paths to read Variant fields. Cast Variant fields explicitly. Use QUALIFY to filter window ranks."
* **Validation Rules**: ตรวจสอบความถูกต้องของคิวรีผ่าน SQLGlot ด้วย `dialect='snowflake'`

---

### 4.7 BigQuery Dialect Specification

* **Identifier Rules**: การอ้างอิงชื่อตารางต้องใช้รูปแบบเต็ม 3 ส่วน (Project-id.dataset_name.table_name) และต้องหุ้มด้วยเครื่องหมาย Backtick (`) เท่านั้น เช่น `project.dataset.orders`
* **Function Rules**: ป้องกัน Query Failure ด้วยการใช้ตระกูล Safe Functions เช่น `SAFE_DIVIDE` และ `SAFE_CAST`
* **Date Rules**:
  * การตัดเวลาให้ใช้ `DATE_TRUNC(created_at, MONTH)` (สังเกต: หน่วยเวลาห้ามใส่เครื่องหมายคำพูดครอบเด็ดขาด)
  * การคำนวณความต่างวันให้ใช้ `DATE_DIFF(end_date, start_date, DAY)`
* **STRUCT/ARRAY/JSON Rules**:
  * ข้อมูล STRUCT ให้เข้าถึงฟิลด์ด้วยจุดทศนิยมปกติ เช่น `address.city`
  * ข้อมูล ARRAY ต้องใช้คำสั่ง `UNNEST` ร่วมในส่วน FROM เสมอ เช่น `FROM dataset.table, UNNEST(tags) AS t`
  * ข้อมูลประเภท JSON ต้องเข้าถึงข้อมูลด้วยฟังก์ชัน `JSON_VALUE(col, '$.user_id')`
* **Type Conversion Rules**: ใช้ `SAFE_CAST(val AS INT64)` เพื่อป้องกันคิวรีเออร์เรอร์จากการแปลงรูปแบบข้อมูลที่เข้ากันไม่ได้
* **Partition Filter & Cluster Rules**: ตารางที่มีขนาดใหญ่ (Big Tables) มักจะมีการตั้งค่า Partitioned fields (เช่น วันที่) ซึ่งในคำสั่ง `WHERE` LLM จะต้องใส่ฟิลด์ Partition นี้เสมอเพื่อประหยัด Token และป้องกันการสืบค้นข้อมูลเกินขีดจำกัด (Scan Limit)
* **Unsupported Features**:
  * ไม่รองรับ DML/DDL หรือคำสั่งภายนอกเชิงสถิติ (GIS/ML) ในเฟสแรก
* **Prompt Rules**: "Generate GoogleSQL for BigQuery. Use backticks for full table paths. Avoid zero division errors using SAFE_DIVIDE. Always check partition fields and apply filters in WHERE."
* **Validation Rules**: ตรวจสอบ syntax โครงสร้างคิวรีผ่าน SQLGlot ด้วย `dialect='bigquery'`

---

## 📊 5. Dashboard & Chart Types (ประเภทกราฟและเงื่อนไขการวาดตาม Power BI)

เพื่อรองรับการวิเคราะห์ข้อมูลระดับองค์กรที่เทียบเท่ากับ **Microsoft Power BI** ระบบ GenBI จะต้องมีประเภทกราฟและการแสดงผลที่ถอดแบบมาจาก Power BI Default Visuals ทั้งหมด โดยมีเงื่อนไขโครงสร้างข้อมูล (Data Requirements) และตรรกะในการเลือกใช้งาน (Mapping Logic) สำหรับทีม Frontend และ QA ในการตรวจสอบดังนี้:

### 5.1 หมวดหมู่กราฟแท่ง (Bar and Column Charts)
ใช้เพื่อเปรียบเทียบค่าระหว่างหมวดหมู่ที่ไม่ต่อเนื่องกัน (Categorical)

| ประเภทกราฟ (Power BI Visual Name) | เงื่อนไขลักษณะข้อมูล (Data Requirements) | การจับคู่ฟิลด์ (Field Mapping) | การนำไปใช้จริงใน GenBI |
| :--- | :--- | :--- | :--- |
| **1. Stacked Bar Chart**<br>(แท่งแนวนอนสะสม) | • 1 Category มิติหลัก<br>• 1 Category ย่อยเพื่อแบ่งกลุ่มสะสม (Legend)<br>• >= 1 ตัวเลขวัดผล (Measure) | **Axis**: หมวดหมู่หลัก (แกน Y)<br>**Legend**: หมวดหมู่ย่อย<br>**Values**: ตัวเลขวัดผล | แสดงสัดส่วนยอดรวมแยกย่อยแนวนอน เช่น ยอดขายรายสินค้าแยกตามภาค |
| **2. Stacked Column Chart**<br>(แท่งแนวตั้งสะสม) | • 1 Category มิติหลัก<br>• 1 Category ย่อยเพื่อแบ่งกลุ่มสะสม (Legend)<br>• >= 1 ตัวเลขวัดผล (Measure) | **Axis**: หมวดหมู่หลัก (แกน X)<br>**Legend**: หมวดหมู่ย่อย<br>**Values**: ตัวเลขวัดผล | แสดงสัดส่วนยอดรวมรายกลุ่มตามเวลา/ภาค เช่น ยอดขายรายสาขาแยกตามกลุ่มอายุลูกค้า |
| **3. Clustered Bar Chart**<br>(แท่งแนวนอนเปรียบเทียบ) | • 1 Category มิติหลัก<br>• >= 1 ตัวเลขวัดผล (Measure)<br>• สามารถมี Legend ย่อยได้ | **Axis**: หมวดหมู่หลัก (แกน Y)<br>**Legend**: หมวดหมู่ย่อย<br>**Values**: ตัวเลขวัดผล | เปรียบเทียบปริมาณข้อมูลแบบแนวนอนเคียงข้างกัน เช่น ยอดขายแยกตามสาขาและแบรนด์สินค้า |
| **4. Clustered Column Chart**<br>(แท่งแนวตั้งเปรียบเทียบ) | • 1 Category มิติหลัก<br>• >= 1 ตัวเลขวัดผล (Measure)<br>• สามารถมี Legend ย่อยได้ | **Axis**: หมวดหมู่หลัก (แกน X)<br>**Legend**: หมวดหมู่ย่อย<br>**Values**: ตัวเลขวัดผล | เปรียบเทียบข้อมูลรายภาค/เวลาเคียงข้างกันแบบแท่งแนวตั้ง เช่น ยอดขายรายเดือนเปรียบเทียบ 2 ปี |
| **5. 100% Stacked Bar Chart**<br>(แท่งแนวนอนสะสมร้อยละ) | • 1 Category มิติหลัก<br>• 1 Category ย่อย (Legend)<br>• 1 ตัวเลขวัดผล (Measure) | **Axis**: หมวดหมู่หลัก (แกน Y)<br>**Legend**: หมวดหมู่ย่อย<br>**Values**: ตัวเลขวัดผล (%) | เน้นวิเคราะห์สัดส่วนเปอร์เซ็นต์สะสมแนวนอน เช่น สัดส่วนช่องทางชำระเงินของแต่ละสาขา |
| **6. 100% Stacked Column Chart**<br>(แท่งแนวตั้งสะสมร้อยละ) | • 1 Category มิติหลัก<br>• 1 Category ย่อย (Legend)<br>• 1 ตัวเลขวัดผล (Measure) | **Axis**: หมวดหมู่หลัก (แกน X)<br>**Legend**: หมวดหมู่ย่อย<br>**Values**: ตัวเลขวัดผล (%) | เน้นวิเคราะห์สัดส่วนเปอร์เซ็นต์สะสมแนวตั้ง เช่น สัดส่วนกลุ่มสินค้าที่ถูกซื้อรายเดือน |

---

### 5.2 หมวดหมู่กราฟเส้นและกราฟพื้นที่ (Line and Area Charts)
ใช้เพื่อติดตามแนวโน้มและการเปลี่ยนแปลงตามเวลาอย่างต่อเนื่อง (Time-Series)

| ประเภทกราฟ (Power BI Visual Name) | เงื่อนไขลักษณะข้อมูล (Data Requirements) | การจับคู่ฟิลด์ (Field Mapping) | การนำไปใช้จริงใน GenBI |
| :--- | :--- | :--- | :--- |
| **7. Line Chart**<br>(กราฟเส้น) | • 1 Date/Time หรือ ลำดับข้อมูลต่อเนื่อง<br>• >= 1 ตัวเลขวัดผล (Measure) | **Axis**: วัน/เวลา (แกน X)<br>**Values**: ค่าตัวเลขต่อเนื่อง (แกน Y) | วิเคราะห์ทิศทางและแนวโน้ม เช่น ยอดขายรายวัน หรือ อุณหภูมิรายชั่วโมง |
| **8. Area Chart**<br>(กราฟพื้นที่) | • 1 Date/Time หรือ ลำดับต่อเนื่อง<br>• >= 1 ตัวเลขวัดผล (Measure)<br>• แสดงพื้นที่ระบายสีใต้เส้นกราฟ | **Axis**: วัน/เวลา (แกน X)<br>**Values**: ตัวเลขวัดผล (แกน Y) | ใช้เมื่อต้องการเปรียบเทียบปริมาตรรวมที่เกิดขึ้น เช่น ปริมาณผู้ใช้งานพร้อมกันสะสมตามเวลา |
| **9. Stacked Area Chart**<br>(กราฟพื้นที่สะสม) | • 1 Date/Time หรือ ลำดับต่อเนื่อง<br>• 1 Category ย่อย (Legend)<br>• 1 ตัวเลขวัดผล (Measure) | **Axis**: วัน/เวลา (แกน X)<br>**Legend**: หมวดหมู่ย่อย<br>**Values**: ตัวเลขวัดผลสะสม | แสดงผลรวมของปริมาตรสะสมตามช่วงเวลา เช่น ปริมาณการดาวน์โหลดรวมแยกตามหมวดหมู่แอปพลิเคชัน |
| **10. Line and Stacked Column Chart**<br>(กราฟผสมแท่งสะสมและเส้น) | • 1 Date/Time หรือ Category มิติหลัก<br>• >= 2 ตัวเลขวัดผลต่างประเภทหน่วยวัด (Dual Axis) | **Shared Axis**: มิติร่วม<br>**Column Values**: ยอดผลรวมสะสม<br>**Line Values**: ดัชนี/สัดส่วน | เปรียบเทียบข้อมูลสองมาตรวัด เช่น ปริมาณยอดขายสะสม (แท่ง) ร่วมกับ % กำไรขั้นต้น (เส้น) |
| **11. Line and Clustered Column Chart**<br>(กราฟผสมแท่งกลุ่มและเส้น) | • 1 Date/Time หรือ Category มิติหลัก<br>• >= 2 ตัวเลขวัดผลต่างประเภทหน่วยวัด (Dual Axis) | **Shared Axis**: มิติร่วม<br>**Column Values**: ยอดผลเปรียบเทียบกลุ่ม<br>**Line Values**: อัตราการเติบโต | เปรียบเทียบยอดขายรวมรายสาขา (แท่ง) คู่กับ % อัตราความพึงพอใจของลูกค้า (เส้น) |

---

### 5.3 หมวดหมู่การวิเคราะห์กระบวนการและทิศทาง (Waterfall, Funnel, and Ribbon)
ใช้สำหรับการวิเคราะห์กระบวนการขั้นบันไดหรือการเปลี่ยนแปลงตำแหน่ง

| ประเภทกราฟ (Power BI Visual Name) | เงื่อนไขลักษณะข้อมูล (Data Requirements) | การจับคู่ฟิลด์ (Field Mapping) | การนำไปใช้จริงใน GenBI |
| :--- | :--- | :--- | :--- |
| **12. Ribbon Chart**<br>(กราฟริบบิ้น) | • 1 Date/Time มิติแกน X<br>• 1 Category เพื่อจัดอันดับย่อย<br>• 1 ตัวเลขวัดผล (Measure) | **Axis**: วัน/เวลา (แกน X)<br>**Legend**: หมวดหมู่ย่อย<br>**Values**: ตัวเลขวัดผล | แสดงการไต่เต้าหรือสลับอันดับ (Rank) ของหมวดหมู่ตามเวลา เช่น อันดับแบรนด์ขายดีในแต่ละปี |
| **13. Waterfall Chart**<br>(กราฟน้ำตก) | • 1 Category เป็นขั้นตอนหรือการเปลี่ยนแปลง<br>• 1 ตัวเลขวัดผลที่เป็นค่าบวก/ลบ | **Category**: ขั้นตอน/ช่วงเวลา<br>**Y-Axis**: ค่าการเปลี่ยนแปลง (Variance) | แสดงผลกระทบรวมของรายการบวกและลบต่อเนื่อง เช่น การแจกแจงกำไร/ขาดทุนสะสม หรือการไหลเข้าออกของกระแสเงินสด |
| **14. Funnel Chart**<br>(กราฟกรวย) | • 1 Category ที่มีลำดับขั้นตอนกระบวนการ<br>• 1 ตัวเลขวัดผลสะสมที่มีแนวโน้มลดลงเรื่อยๆ | **Group**: ขั้นตอนของกระบวนการ<br>**Values**: จำนวน/ปริมาณข้อมูล | วิเคราะห์อัตราการสูญเสียหรือ Conversion Rate ในกระบวนการ เช่น อัตราการซื้อสินค้าตั้งแต่เข้าชมหน้าแรกไปถึงหน้าจ่ายเงิน |

---

### 5.4 หมวดหมู่กราฟจุดและฟองสบู่ (Scatter and Bubble Charts)
ใช้เพื่อดูความสัมพันธ์และการกระจายตัวของสองตัวแปรเชิงตัวเลข

| ประเภทกราฟ (Power BI Visual Name) | เงื่อนไขลักษณะข้อมูล (Data Requirements) | การจับคู่ฟิลด์ (Field Mapping) | การนำไปใช้จริงใน GenBI |
| :--- | :--- | :--- | :--- |
| **15. Scatter Chart**<br>(กราฟจุดกระจาย) | • >= 2 ตัวเลขวัดผล (Measure X และ Y)<br>• 1 Category สำหรับการวางจุด (Details) | **Details**: มิติของจุดข้อมูล<br>**X-Axis**: ตัวเลขมาตรวัด 1<br>**Y-Axis**: ตัวเลขมาตรวัด 2 | แสดงการพึ่งพากันระหว่างข้อมูลเชิงตัวเลข เช่น ความสัมพันธ์ระหว่างงบโฆษณา (X) และยอดขาย (Y) |
| **16. Bubble Chart**<br>(กราฟฟองสบู่) | • >= 3 ตัวเลขวัดผล (Measure X, Y และ Size)<br>• 1 Category สำหรับการวางจุด (Details)<br>• สามารถใส่ Category สำหรับระบายสีจุดได้ (Legend) | **Details**: มิติของจุดข้อมูล<br>**X-Axis**: ตัวเลขมาตรวัด 1<br>**Y-Axis**: ตัวเลขมาตรวัด 2<br>**Size**: ขนาดฟองสบู่ (ตัวเลขมาตรวัด 3) | วิเคราะห์ความคุ้มค่าร่วม 3 มิติ เช่น งบโฆษณา (X) ยอดขาย (Y) และจำนวนพนักงานขาย (Size ฟองสบู่) |

---

### 5.5 หมวดหมู่สัดส่วนและพื้นที่ (Pie, Donut, and Treemaps)
ใช้สำหรับจัดแสดงสัดส่วนจากผลรวมทั้งหมด

| ประเภทกราฟ (Power BI Visual Name) | เงื่อนไขลักษณะข้อมูล (Data Requirements) | การจับคู่ฟิลด์ (Field Mapping) | การนำไปใช้จริงใน GenBI |
| :--- | :--- | :--- | :--- |
| **17. Pie Chart**<br>(กราฟวงกลม) | • 1 Category ที่มีมิติไม่เกิน 5-7 หมวดหมู่<br>• 1 ตัวเลขวัดผล (Measure) | **Legend**: หมวดหมู่ย่อย<br>**Values**: ตัวเลขวัดผล | แสดงสัดส่วนจากยอดขายทั้งหมดสำหรับสินค้ากลุ่มย่อยที่มีข้อมูลไม่มาก เช่น สัดส่วนยอดขายตามเพศผู้ซื้อ |
| **18. Donut Chart**<br>(กราฟโดนัท) | • 1 Category ที่มีมิติน้อย<br>• 1 ตัวเลขวัดผล (Measure)<br>• มีพื้นที่ตรงกลางแสดงผลรวมยอดสะสม | **Legend**: หมวดหมู่ย่อย<br>**Values**: ตัวเลขวัดผล | ทำงานเหมือนกราฟวงกลมแต่นิยมใส่ค่าผลรวมหลักไว้ตรงกลาง เช่น สัดส่วนลูกค้าสมัครสมาชิกแบบปกติ/พรีเมียม |
| **19. Treemap**<br>(แผนภูมิสี่เหลี่ยมจัดชั้น) | • >= 1 Category (รองรับแบบลำดับชั้น Hierarchy)<br>• 1 ตัวเลขวัดผล (Measure)<br>• เหมาะกับกลุ่มข้อมูลที่มีมิติจำนวนมาก | **Group**: หมวดหมู่หลัก/ย่อย<br>**Values**: ขนาดของสี่เหลี่ยมตามปริมาณ | แสดงภาพเชิงโครงสร้างตามสัดส่วน เช่น ยอดขายหมวดหมู่สินค้าและหมวดหมู่ย่อยที่มีจำนวนมากถึง 20-30 รายการ |

---

### 5.6 หมวดหมู่ตัวชี้วัดสำคัญและการ์ด (KPIs, Cards, and Gauges)
ใช้แสดงตัวเลขเด่นที่ต้องการสื่อสารถึงผลสำเร็จโดยตรง

| ประเภทกราฟ (Power BI Visual Name) | เงื่อนไขลักษณะข้อมูล (Data Requirements) | การจับคู่ฟิลด์ (Field Mapping) | การนำไปใช้จริงใน GenBI |
| :--- | :--- | :--- | :--- |
| **20. Card (Single Number)**<br>(การ์ดค่าเดี่ยว) | • 1 แถว และ 1 คอลัมน์ เท่านั้น<br>• เป็นผลรวมหรือสถิติเชิงเดี่ยว | **Fields**: ตัวเลข/ข้อความค่าเดียว | แสดงสรุปยอดขายหลัก เช่น *$5.4M* หรือ *120,400 คน* |
| **21. Multi-row Card**<br>(การ์ดหลายแถว) | • ข้อมูลตารางขนาดเล็ก<br>• แสดงผลการ์ดเป็นแบบสรุปย่อยต่อกลุ่ม | **Fields**: ชุดมิติข้อมูลและตัวเลขที่ต้องการแสดง | แสดงรายละเอียดของกลุ่มแบบสั้น เช่น รายละเอียดผลงานของ Top Sales 3 อันดับแรก |
| **22. Gauge Chart**<br>(เกจความคืบหน้า) | • 1 ตัวเลขวัดผลจริง (Actual Value)<br>• 1-2 ตัวเลขเป้าหมาย (Target/Max Value) | **Value**: ค่าปัจจุบัน<br>**Target value**: เป้าหมายที่กำหนด | แสดงความสำเร็จเมื่อเทียบกับเป้าหมาย เช่น ยอดขายสะสมเทียบกับเป้าการขายประจำไตรมาส (เป้าที่ 10 ล้าน ตอนนี้ทำได้ 7 ล้าน) |
| **23. KPI Visual**<br>(ตัวแสดงสถานะวัดผลหลัก) | • 1 ตัวเลขวัดผลในปัจจุบัน (Indicator)<br>• 1 มิติระยะเวลา (Trend Axis)<br>• 1 ตัวเลขเป้าหมายเปรียบเทียบ (Target Goal) | **Indicator**: ค่าตัวเลขวัดผล<br>**Trend axis**: แกนเวลาแสดงแนวโน้มด้านหลัง<br>**Target goals**: ค่าเป้าหมาย | แสดงความคืบหน้าพร้อมประเมินสถานะ (เขียว/แดง) เช่น จำนวนผู้ใช้งานระบบเทียบกับเป้าหมายประจำเดือน |

---

### 5.7 หมวดหมู่การแสดงผลเชิงแผนที่ (Geographic Maps)
ใช้สำหรับจัดแสดงข้อมูลที่มีพิกัดหรือชื่อทางภูมิศาสตร์ (ในเฟสแรกจะพิจารณารันบนฐานข้อมูลที่มีข้อมูลพิกัด)

| ประเภทกราฟ (Power BI Visual Name) | เงื่อนไขลักษณะข้อมูล (Data Requirements) | การจับคู่ฟิลด์ (Field Mapping) | การนำไปใช้จริงใน GenBI |
| :--- | :--- | :--- | :--- |
| **24. Map (Basic Bubble)**<br>(แผนที่ฟองสบู่) | • คอลัมน์พิกัดละติจูด/ลองจิจูด หรือชื่อเมือง/ประเทศ<br>• 1 ตัวเลขวัดผลสำหรับขนาดฟองสบู่ | **Location**: ชื่อที่อยู่/พิกัด<br>**Size**: ตัวเลขมาตรวัดกำหนดขนาดจุด | แสดงจุดความหนาแน่นเชิงปริมาณในแผนที่โลก เช่น ยอดขายแยกตามสาขาและพิกัดที่ตั้งสาขา |
| **25. Filled Map**<br>(แผนที่ระบายสีพื้นที่) | • คอลัมน์ชื่อประเทศ จังหวัด หรือเขตการเมืองที่ชัดเจน<br>• 1 ตัวเลขวัดผลสำหรับเฉดสี (Color Saturation) | **Location**: ข้อมูลเขตการปกครอง<br>**Color Saturation**: ค่าเฉดสีตามสัดส่วน | แสดงการแจกแจงทางภูมิศาสตร์ เช่น เฉดสียอดขายรวมแยกตามประเทศหรือรายจังหวัดในไทย |
| **26. Shape Map**<br>(แผนที่โครงร่าง) | • ข้อมูลภูมิภาคที่มีความจำเพาะเชิงโครงร่าง (SVG/TopoJSON)<br>• เปรียบเทียบพื้นที่โดยไม่จำเป็นต้องใช้แผนที่จริง | **Location**: เขตข้อมูลเชิงเปรียบเทียบ<br>**Color**: สัดส่วนความเข้มของสี | วิเคราะห์สเปกตรัมผลลัพธ์แยกตามเขตการตลาดเฉพาะขององค์กร |
| **27. Azure Map**<br>(แผนที่ Azure ขั้นสูง) | • พิกัดแบบ Spatial Data ละเอียดสูง<br>• รองรับเลเยอร์การซ้อนทับภาพแผนที่ | **Location**: พิกัดเชิงลึก<br>**Size/Color**: ตัวเลขวัดผล | ใช้สำหรับระบบวิเคราะห์เชิงภูมิศาสตร์ขั้นสูง (มักถูกผลักไป Phase ถัดไป) |

---

### 5.8 หมวดหมู่ตารางข้อมูล (Tables and Matrices)
ใช้แสดงข้อมูลที่มีปริมาณคอลัมน์เยอะและมีรายละเอียดครบถ้วน

| ประเภทกราฟ (Power BI Visual Name) | เงื่อนไขลักษณะข้อมูล (Data Requirements) | การจับคู่ฟิลด์ (Field Mapping) | การนำไปใช้จริงใน GenBI |
| :--- | :--- | :--- | :--- |
| **28. Table**<br>(ตารางข้อมูลดิบ) | • ข้อมูลคอลัมน์ทั่วไปจำนวนมาก<br>• มีแถวจำกัด (Enforced LIMIT) | **Values**: รายการคอลัมน์ทั้งหมด | แสดงผลลัพธ์ข้อมูลดิบจาก query ตรง เช่น ตารางสรุปประวัติธุรกรรมซื้อขาย |
| **29. Matrix**<br>(ตารางแบบไขว้/Pivot) | • >= 2 Categories (ทำเป็นแกนแนวตั้งและแกนนอน)<br>• >= 1 ตัวเลขวัดผล (Measure)<br>• รองรับการพับ/ขยายข้อมูล (Row/Column Groups) | **Rows**: หมวดหมู่หลัก (แกน Y)<br>**Columns**: หมวดหมู่ย่อย (แกน X)<br>**Values**: ตัวเลขวัดผลคำนวณร่วม | แสดงผลการแจกแจงข้อมูลสองมิติเชิงไขว้ เช่น ยอดขายจำแนกตามรายเดือน (คอลัมน์) และประเภทสินค้า (แถว) |

---

### 5.9 หมวดหมู่การวิเคราะห์ขั้นสูงและ AI Visuals
กลุ่ม visual อัจฉริยะที่ใช้ตรรกะประมวลผลเชิงลึก (จะถูกจัดทำเป็น Mockup และผูก API ในระยะถัดไป)

| ประเภทกราฟ (Power BI Visual Name) | เงื่อนไขลักษณะข้อมูล (Data Requirements) | การจับคู่ฟิลด์ (Field Mapping) | การนำไปใช้จริงใน GenBI |
| :--- | :--- | :--- | :--- |
| **30. Key Influencers**<br>(ตัววิเคราะห์ปัจจัยหลัก) | • 1 คอลัมน์ที่ต้องการวิเคราะห์ผลลัพธ์ (Analyze)<br>• >= 2 คอลัมน์ตัวแปรส่งผล (Explain By) | **Analyze**: ผลลัพธ์ตัวตั้งหลัก<br>**Explain by**: ตัวแปรคาดว่าจะส่งผล | ค้นหาปัจจัยหลักที่กระตุ้นยอดขาย หรือ วิเคราะห์สาเหตุหลักที่ทำให้อัตราลูกค้าชะลอตัว (Churn) |
| **31. Decomposition Tree**<br>(แผนภูมิต้นไม้แยกส่วน) | • 1 ตัวเลขมาตรวัดที่ต้องการกระจายผล (Analyze)<br>• >= 2 คอลัมน์ลำดับชั้นการสืบค้น (Explain By) | **Analyze**: ค่าตั้งต้น<br>**Explain by**: โครงสร้างลำดับชั้น | ช่วยให้วิเคราะห์ข้อมูลลงลึกแยกตามระดับชั้นยืดหยุ่น เช่น แจกแจงยอดขายรวมลงไปตามหมวดหมู่ -> แบรนด์ -> สาขา |
| **32. Q&A Visual**<br>(กล่องคำถามตอบอัจฉริยะ) | • การสืบค้นและแสดงผลในตัวผ่านภาษาธรรมชาติ | **Inputs**: ข้อความคำถามภาษาธรรมชาติ | ระบบย่อยที่ให้ผู้ใช้ค้นหาข้อมูลภายในหน้ารายงานโดยตรง (คล้ายโครงสร้าง Core Chat ของ GenBI) |
| **33. Smart Narrative**<br>(คำบรรยายอัจฉริยะ) | • สรุปข้อความบรรยายผลลัพธ์จากข้อมูลใน Dashboard อัตโนมัติ | **Inputs**: ข้อมูลสรุปเชิงสถิติทั้งหมดในหน้า | สร้างข้อความอธิบายสรุปสั้นๆ เช่น *"ยอดขายในเดือนนี้เพิ่มขึ้น 12% นำโดยสาขากรุงเทพฯ"* |
| **34. Slicer**<br>(ตัวกรองข้อมูลบนรายงาน) | • 1 คอลัมน์ประเภทหมวดหมู่หรือช่วงตัวเลข/วันที่ | **Fields**: มิติข้อมูลที่ต้องการใช้กรอง | ใช้ในการควบคุม Filter ข้อมูลของ widgets ทั้งหมดในหน้าจอรายงานร่วมกัน |
| **35. R Script / Python Visual** | • คำสั่งสคริปต์ R หรือ Python เพื่อวาดรูปกราฟเชิงลึก | **Scripts**: โค้ด R/Python<br>**Values**: ตัวแปรข้อมูลอินพุต | วาดกราฟทางสถิติซับซ้อนที่ไม่มีบนแพลตฟอร์ม (ถูกจัดเป็น out-of-scope สำหรับ end-user ใน v1.0) |
| **36. Power Apps / Power Automate** | • การเชื่อมต่อแอปพลิเคชันและการทำงานอัตโนมัติ | **Actions**: ข้อมูลการทริกเกอร์ | ใช้สำหรับเชื่อมโยงการทำงานไปยังระบบส่งเมลหรือทริกเกอร์ภายนอก (เป็น out-of-scope ในเฟสแรก) |

---

## 🛠️ 6. แหล่งอ้างอิงข้อมูลภายนอก (External References)

* **Power BI Visual Types Microsoft Docs**: [Microsoft Power BI Visualizations List and Documentation](https://learn.microsoft.com/en-us/power-bi/visuals/power-bi-report-visualizations) - เอกสารทางการของ Microsoft ที่แสดงประเภท visual เริ่มต้นทั้งหมดและการใช้งาน
* **SQLGlot Dialects Support Docs**: [SQLGlot Dialect Configurations Reference](https://github.com/tobymao/sqlglot/blob/main/sqlglot/dialects/__init__.py) - เอกสารอ้างอิงโครงสร้างและรายชื่อ Dialects ทั้งหมดของ SQLGlot เพื่อใช้แมปและแปลง Syntax SQL
* **Recharts API Documentation**: [Recharts Chart Components API](https://recharts.org/en-US/api) - รายละเอียดข้อกำหนดรูปแบบข้อมูลของ Recharts เพื่อใช้ทำโครงสร้าง DashboardSpec ใน Next.js
* **Apache ECharts Specification**: [ECharts Options Specification Guide](https://echarts.apache.org/en/option.html) - โครงสร้างและ Dialect JSON สำหรับใช้เรนเดอร์กราฟที่มีความซับซ้อนของข้อมูลสูง
