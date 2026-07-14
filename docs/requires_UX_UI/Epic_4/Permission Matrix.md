# Permission Matrix & Role Management Spec (Epic 4) 
Define business user, data analyst, workspace owner, editor, viewer, external viewer, data engineer, and administrator personas

เอกสารนี้กำหนดโครงสร้างและรายละเอียดการบริหารจัดการสิทธิ์ (Role-Based Access Control - RBAC) และตารางสิทธิ์ (Permission Matrix) ของระบบ GenBI โดยอ้างอิงข้อมูลจาก [requirements_baseline.md](file:///C:/Users/admin/Downloads/requires_UX_UI/requirements_baseline.md) และข้อกำหนดเฉพาะในระบบ

---

## 1. ผู้ใช้งานและบทบาทในระบบ (Roles)

ระบบประกอบด้วยบทบาทพื้นฐานเริ่มต้น (Default Roles) จำนวน 4 บทบาท และระบบสามารถสร้างบทบาทเพิ่มเติมได้อย่างยืดหยุ่น:

1. **Admin (ผู้ดูแลระบบ)**: ผู้มีอำนาจสูงสุดในการจัดการผู้ใช้, เชื่อมต่อแหล่งข้อมูล, ลงทะเบียนโมเดล LLM และเป็นผู้เดียวที่เข้าถึงฟีเจอร์การสร้างและแก้ไขสิทธิ์ของบทบาทต่างๆ
2. **Data Analyst (นักวิเคราะห์ข้อมูล)**: ผู้เชี่ยวชาญด้านข้อมูลที่ทำหน้าที่ดูแลโครงสร้างข้อมูล (Semantic Layer), จัดเตรียมตัวอย่างคำสั่ง SQL (Gold Dataset) และตรวจสอบความถูกต้องเชิงเทคนิค
3. **Business Analyst (นักวิเคราะห์ธุรกิจ)**: ผู้ใช้งานระดับกลางที่ต้องการดึงข้อมูล, วิเคราะห์เทรนด์ธุรกิจ, ปรับแต่งหรือแก้ไข Dashboard
4. **User (ผู้ใช้งานทั่วไป)**: ผู้ใช้งานทั่วไปใน Workspace ที่ต้องการสืบค้นข้อมูลผ่านภาษาธรรมชาติและดูรายงานที่สร้างขึ้น

---

## 2. ฟีเจอร์การบริหารจัดการบทบาทแบบไดนามิก (Dynamic Role Management)

ฟีเจอร์นี้ **สงวนสิทธิ์ให้เฉพาะ Admin เท่านั้น** ที่สามารถเข้าถึงและใช้งานได้ โดยมีรายละเอียดการทำงานดังนี้:

* **สร้างบทบาทใหม่ (Create New Role)**: Admin สามารถกดปุ่ม `Create New Role` เพื่อสร้างบทบาทแบบ Custom ขึ้นมาใหม่ (เช่น *Data Architect*, *Data Engineer*, หรือ *External Viewer*)
* **แก้ไขสิทธิ์ของแต่ละบทบาท (Edit Role Permissions)**: เมื่อ Admin คลิกเข้าไปที่บทบาทใดๆ (ทั้งบทบาทเริ่มต้นและบทบาทที่สร้างขึ้นใหม่) จะสามารถเปิด-ปิดสิทธิ์การใช้งานของบทบาทนั้นๆ ได้ตามตารางควบคุมสิทธิ์ (Permission Matrix Grid)

---

## 3. ตารางควบคุมสิทธิ์และสิทธิ์ที่แก้ไขได้ (Editable Permission Matrix)

ตารางด้านล่างนี้แสดงสิทธิ์ในมิติต่างๆ ที่ Admin สามารถเข้าไปแก้ไข เปิดใช้งาน (✔️) หรือปิดใช้งาน (❌) ให้กับแต่ละบทบาทในหน้าการจัดการระบบ (ตัวอย่างด้านล่างแสดงตัวเลือกสิทธิ์สำหรับบทบาทต่างๆ):

| หมวดหมู่สิทธิ์ / การดำเนินการ (Permission / Action) | Data Architect (ตัวอย่าง) | Analyst (ตัวอย่าง) | Viewer (ตัวอย่าง) | รายละเอียดและพฤติกรรมของระบบ (Behavior Spec) |
| :--- | :---: | :---: | :---: | :--- |
| **📁 DATA ACCESS (การเข้าถึงข้อมูล)** | | | | |
| **View Data** (Browse datasets & table schemas) | ✔️ | ✔️ | ✔️ | อนุญาตให้เข้าดูโครงสร้างตาราง ชื่อฟิลด์ และ Schema ของแหล่งข้อมูล |
| **Execute Queries** (Run SQL commands in query editor) | ✔️ | ✔️ | ❌ | อนุญาตให้รันคำสั่ง SQL ใน Query Editor เพื่อเรียกดูข้อมูลจริง |
| **Export Results** (Download data in CSV/JSON/Parquet) | ✔️ | ❌ | ❌ | อนุญาตให้ดาวน์โหลดข้อมูลผลลัพธ์ออกมาเป็นไฟล์ภายนอกระบบ |
| **👥 MANAGEMENT (การบริหารจัดการ)** | | | | |
| **Invite Users** (Add new members to org) | ❌ | ❌ | ❌ | สิทธิ์ในการเชิญผู้ใช้รายใหม่เข้าสู่ระบบหรือองค์กร |
| **Edit Roles** (Modify permission matrix for roles) | ❌ | ❌ | ❌ | สิทธิ์แก้ไขตาราง Permission Matrix สำหรับบทบาทอื่นๆ (สิทธิ์เฉพาะ Admin เท่านั้น) |
| **Manage Billing** (Update credit cards & billing info) | ❌ | ❌ | ❌ | สิทธิ์จัดการข้อมูลการเงิน การเรียกเก็บเงิน และบัตรเครดิต |
| **💡 AI FEATURES (ฟังก์ชันปัญญาประดิษฐ์)** | | | | |
| **Change LLM Models** (Switch LLM providers/models) | ✔️ | ❌ | ❌ | สิทธิ์ในการเปลี่ยนโมเดล AI (เช่น GPT-4, Claude 3, Local Llama) ในช่องแชท |
| **Configure API Keys** (Manage credentials/connectors) | ✔️ | ❌ | ❌ | สิทธิ์จัดการ credentials คีย์เชื่อมต่อฐานข้อมูล หรือ BYOK API Keys |
| **View Usage Analytics** (Monitor token & query usage) | ✔️ | ✔️ | ❌ | สิทธิ์เข้าดูสถิติการใช้งาน Token และปริมาณ Query แยกรายผู้ใช้ |

*หมายเหตุ: สิทธิ์ในกลุ่ม **MANAGEMENT** (Invite Users, Edit Roles, Manage Billing) ในบทบาททั่วไปจะถูกตั้งค่าปิดใช้งาน (❌) ไว้เป็นค่าเริ่มต้น เพื่อความปลอดภัย และเป็นขอบเขตงานของ Admin ในระดับองค์กร*

---

## 4. ข้อกำหนดการบังคับใช้และระบบความปลอดภัย (Security Enforcement)

1. **Enforcement Layer**: สิทธิ์ทั้งหมดที่ถูกกำหนดใน Permission Matrix นี้ จะต้องถูกตรวจสอบและบังคับใช้ (Enforced) ในทุกเลเยอร์ของแอปพลิเคชัน ตั้งแต่ระดับ **UI Components** (ซ่อนปุ่ม/เมนูที่ไม่ได้รับอนุญาต), **API Routes (BFF)**, **Retrieval Service**, ไปจนถึงเลเยอร์ **Query Execution** ใน backend
2. **Default Deny**: หากมีการสร้างบทบาทใหม่ด้วยปุ่ม `Create New Role` สิทธิ์เริ่มต้นของสิทธิ์ที่มีความเสี่ยงสูงทั้งหมด (เช่น Execute Queries, Export Results) จะถูกปิดใช้งาน (❌) เป็นค่าเริ่มต้น จนกว่า Admin จะเข้าไปแก้ไขเปิดใช้งาน
3. **Read-Only Context**: แม้บทบาทใดๆ จะได้รับสิทธิ์ `Execute Queries` แต่การประมวลผลคำสั่ง SQL จะถูกกรองด้วย AST Parsing (SQLGlot) เพื่ออนุญาตเฉพาะคำสั่งประเภทอ่านข้อมูล (`SELECT`-only) ภายใต้ Read-only database credentials เท่านั้น
