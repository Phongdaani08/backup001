# แผนการแก้ไขความปลอดภัย (Security Remediation Plan)
# AI_GenBI Project - Enterprise Grade Security Improvements

## Executive Summary

เอกสารนี้ระบุปัญหาด้านความปลอดภัยที่พบในโปรเจกต์ AI_GenBI และแผนการแก้ไขตามมาตรฐานองค์กร (Enterprise Grade Standards)

**Severity:** HIGH
**Priority:** CRITICAL
**Timeline:** 2-3 Weeks
**Impact:** Security, Compliance, Architecture

---

## ปัญหาที่พบทั้งหมด (Issues Summary)

### 1. JWT Verification Logic ที่ควรอยู่หลังบ้านแต่อยู่หน้าบ้าน ✅ FIXED
- **Severity:** CRITICAL
- **File:** `frontend/src/lib/auth/session.ts`
- **Issue:** Frontend ใช้ `SESSION_SECRET` verify JWT signature และ validate expiration
- **Fix:** แทนที่ `verifyJwt()` ด้วย `decodeJwtPayload()` — decode-only, ไม่ verify signature
- **Date Fixed:** 2026-07-16

### 2. Frontend เรียก Backend โดยตรง (ไม่ผ่าน BFF) ✅ FIXED
- **Severity:** HIGH
- **Files:** `frontend/src/lib/api.ts`, auth route handlers
- **Issue:** Browser เรียก Rust backend โดยตรง ไม่ผ่าน Next.js BFF
- **Fix:** JSON calls ทั้งหมดผ่าน BFF (`/api/...`); SSE streaming ยังคง direct เพื่อ performance
- **Date Fixed:** 2026-07-16

### 3. Environment Variables ที่มี Secrets/Keys ✅ FIXED
- **Severity:** HIGH
- **File:** `frontend/.env.example`
- **Issue:** `SESSION_SECRET`, `FASTAPI_CORE_URL` ชี้ไป service ที่ไม่มี
- **Fix:** ลบ `SESSION_SECRET`; เพิ่ม `RUST_BACKEND_URL` และ `NEXT_PUBLIC_BACKEND_URL`
- **Date Fixed:** 2026-07-16

### 4. Hardcoded API Key ใน UI ✅ FIXED
- **Severity:** MEDIUM
- **File:** `frontend/src/components/SettingsModal.tsx`
- **Issue:** Hardcoded API key "secretapikey123"
- **Fix:** ลบ `defaultValue="secretapikey123"` ออก
- **Date Fixed:** 2026-07-16

### 5. LocalStorage ที่เก็บข้อมูลสำคัญ ✅ FIXED
- **Severity:** MEDIUM
- **Files:** `frontend/src/hooks/use-login-form.ts`, `frontend/src/components/Sidebar.tsx`, `frontend/src/features/chat/components/ConversationExperience.tsx`
- **Issue:** เก็บข้อมูลใน localStorage โดยไม่มี validation หรือ size limit
- **Fix:**
  - `use-login-form.ts`: เปลี่ยน key เป็น `genbi_remember_email`, เพิ่ม email format validation
  - `Sidebar.tsx`: เพิ่ม `loadChatHistory()`/`saveChatHistory()` helpers พร้อม sanitize + max 50 items
  - `ConversationExperience.tsx`: เพิ่ม `readCachedConversationId()` ที่ validate UUID format
- **Date Fixed:** 2026-07-16

---

## แผนการแก้ไขแบบละเอียด (Detailed Remediation Plan)

### Phase 1: JWT Verification Logic Migration (Week 1)
**Priority:** CRITICAL
**Owner:** Backend Team
**Timeline:** 3-4 Days

#### 1.1 ลบ JWT Verification จาก Frontend
**File:** `frontend/src/lib/auth/session.ts`

**Action:**
- ลบ `verifyJwt()` function ทั้งหมด
- แก้ไข `getSession()` ให้แค่ decode payload (อ่านข้อมูลเท่านั้น ไม่ verify)
- ลบการใช้ `SESSION_SECRET` ใน frontend

**Code Changes:**
```typescript
// BEFORE (WRONG)
async function verifyJwt(token: string): Promise<any | null> {
  const secret = process.env.SESSION_SECRET || 'default-session-secret-must-be-32-chars-long'
  const secretKey = await crypto.subtle.importKey(...)
  const isValid = await crypto.subtle.verify(...)
  // ... verify logic
}

// AFTER (CORRECT)
function decodeJwtPayload(token: string): any | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null
    const payload = parts[1]
    return JSON.parse(base64urlDecode(payload))
  } catch {
    return null
  }
}

export async function getSession(request: Request): Promise<any | null> {
  const cookieHeader = request.headers.get('cookie') || ''
  const match = cookieHeader.match(/genbi_session=([^;]+)/)
  if (!match) return null
  
  const jwt = decodeURIComponent(match[0].split('=')[1])
  // Decode only, don't verify - backend will verify
  return decodeJwtPayload(jwt)
}
```

#### 1.2 ลบ SESSION_SECRET จาก Frontend Environment
**File:** `frontend/.env.example`

**Action:**
- ลบ `SESSION_SECRET` ออกจาก frontend environment
- ตรวจสอบว่าไม่มีการใช้ `SESSION_SECRET` ใน frontend อีก

#### 1.3 ตรวจสอบ Backend JWT Verification
**File:** Backend authentication module

**Action:**
- ตรวจสอบว่า backend มี JWT verification ที่เหมาะสม
- ตรวจสอบว่า backend validate token expiration
- ตรวจสอบว่า backend verify signature ด้วย secret key ที่ถูกต้อง

---

### Phase 2: BFF Architecture Enforcement (Week 1-2)
**Priority:** HIGH
**Owner:** Full Stack Team
**Timeline:** 5-7 Days

#### 2.1 Refactor `frontend/src/lib/api.ts` ให้ใช้ BFF
**File:** `frontend/src/lib/api.ts`

**Action:**
- ลบการใช้ `NEXT_PUBLIC_BACKEND_URL`
- แก้ไขทุก function ให้เรียกผ่าน `apiClient.ts` แทน
- ใช้ `apiService.get()`, `apiService.post()`, `apiService.postStream()`

**Code Changes:**
```typescript
// BEFORE (WRONG)
const BASE = process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8080";
export async function createConversation(userId: string, activeDatabaseIds: string[], title?: string) {
  const res = await fetch(`${BASE}/api/conversations`, { ... });
}

// AFTER (CORRECT)
import { apiService } from '@/lib/apiClient'
export async function createConversation(userId: string, activeDatabaseIds: string[], title?: string) {
  return apiService.post('/conversations', { user_id: userId, active_database_ids: activeDatabaseIds, title })
}
```

#### 2.2 Refactor `frontend/src/services/chat/chat.service.ts` ให้ใช้ BFF
**File:** `frontend/src/services/chat/chat.service.ts`

**Action:**
- ลบการใช้ `NEXT_PUBLIC_CHAT_API_BASE_URL`
- แก้ไข `ChatStreamClient` ให้เรียกผ่าน `apiClient.ts`
- ใช้ `apiService.postStream()` สำหรับ streaming

**Code Changes:**
```typescript
// BEFORE (WRONG)
const DEFAULT_CHAT_API_BASE_URL = process.env.NEXT_PUBLIC_CHAT_API_BASE_URL ?? 'http://localhost:8000/api';
export class ChatStreamClient {
  private readonly baseUrl: string;
  constructor(options: ChatStreamClientOptions = {}) {
    this.baseUrl = options.baseUrl ?? DEFAULT_CHAT_API_BASE_URL;
  }
  async streamPrompt(...) {
    const response = await this.fetchImpl(`${this.baseUrl}/chat/stream`, { ... });
  }
}

// AFTER (CORRECT)
import { apiService } from '@/lib/apiClient'
export class ChatStreamClient {
  async streamPrompt(request: ChatRequest, callbacks: ChatStreamCallbacks) {
    const controller = apiService.postStream(
      '/chat/stream',
      { prompt: request.prompt, session_id: request.sessionId, workspace_context: request.workspaceContext },
      callbacks,
      { workspaceId: request.workspaceContext?.workspace_id }
    )
    return controller
  }
}
```

#### 2.3 ลบ Environment Variables ที่ไม่จำเป็น
**File:** `frontend/.env.example`

**Action:**
- ลบ `NEXT_PUBLIC_BACKEND_URL`
- ลบ `NEXT_PUBLIC_CHAT_API_BASE_URL`
- เก็บเฉพาะ environment variables ที่ปลอดภัยสำหรับ frontend

---

### Phase 3: Secrets Management (Week 2)
**Priority:** HIGH
**Owner:** DevOps + Backend Team
**Timeline:** 3-4 Days

#### 3.1 ลบ Hardcoded API Key
**File:** `frontend/src/components/SettingsModal.tsx`

**Action:**
- ลบ `defaultValue="secretapikey123"`
- ทำให้เป็น input field ว่าง หรือดึงค่าจาก backend

**Code Changes:**
```typescript
// BEFORE (WRONG)
<Input.Password placeholder={g('apiKeyPlaceholder')} defaultValue="secretapikey123" />

// AFTER (CORRECT)
<Input.Password placeholder={g('apiKeyPlaceholder')} />
// หรือดึงค่าจาก backend
const [apiKey, setApiKey] = useState('')
useEffect(() => {
  // Fetch API key from backend securely
}, [])
<Input.Password value={apiKey} onChange={(e) => setApiKey(e.target.value)} />
```

#### 3.2 ตรวจสอบ Secrets Management
**Action:**
- ตรวจสอบว่า secrets ทั้งหมดอยู่ใน backend เท่านั้น
- ตรวจสอบว่าใช้ Secret Management System (เช่น HashiCorp Vault, AWS Secrets Manager)
- ตรวจสอบว่าไม่มี secrets ใน codebase

---

### Phase 4: LocalStorage Security (Week 2-3)
**Priority:** MEDIUM
**Owner:** Frontend Team
**Timeline:** 3-4 Days

#### 4.1 ย้าย Auth Token จาก LocalStorage ไป HttpOnly Cookie
**File:** `frontend/src/features/chat/hooks/useConversationController.ts`

**Action:**
- ลบการเก็บ `genbi_auth_token` ใน localStorage
- ใช้ HttpOnly Cookie แทน (backend จะ set cookie)
- ใช้ cookie-based authentication ที่ปลอดภัยกว่า

**Code Changes:**
```typescript
// BEFORE (WRONG)
function getAuthToken(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  return window.localStorage.getItem('genbi_auth_token') ?? undefined;
}

// AFTER (CORRECT)
function getAuthToken(): string | undefined {
  // Token is automatically sent via HttpOnly cookie
  // No need to manually extract it
  return undefined;
}
```

#### 4.2 ย้าย Workspace ID จาก LocalStorage ไป Session/Cookie
**File:** `frontend/src/features/chat/hooks/useConversationController.ts`

**Action:**
- ลบการเก็บ `genbi_workspace_id` ใน localStorage
- ดึง workspace ID จาก session หรือ backend API
- ใช้ session-based context ที่ปลอดภัยกว่า

**Code Changes:**
```typescript
// BEFORE (WRONG)
function getWorkspaceContext(): Record<string, unknown> {
  if (typeof window === 'undefined') return {};
  const workspaceId = window.localStorage.getItem('genbi_workspace_id');
  return workspaceId ? { workspace_id: workspaceId } : {};
}

// AFTER (CORRECT)
function getWorkspaceContext(): Record<string, unknown> {
  // Fetch workspace ID from session or backend API
  // This will be handled by the BFF layer
  return {};
}
```

#### 4.3 ประเมิน "Remember Me" Feature
**File:** `frontend/src/hooks/use-login-form.ts`

**Action:**
- ประเมินความจำเป็นของการเก็บ email ใน localStorage
- ถ้าจำเป็น ให้ใช้ encrypted storage หรือ session-based approach
- ถ้าไม่จำเป็น ให้ลบออก

---

### Phase 5: Testing & Validation (Week 3)
**Priority:** HIGH
**Owner:** QA Team
**Timeline:** 3-4 Days

#### 5.1 Security Testing
**Action:**
- ทำ Penetration Testing หลังจากแก้ไข
- ทำ Static Code Analysis (SAST)
- ทำ Dependency Scanning (SCA)
- ทำ Dynamic Application Security Testing (DAST)

#### 5.2 Functional Testing
**Action:**
- ทำ Integration Testing สำหรับ BFF architecture
- ทำ End-to-End Testing สำหรับ authentication flow
- ทำ Performance Testing สำหรับ SSE streaming

#### 5.3 Compliance Validation
**Action:**
- ตรวจสอบว่าผ่านมาตรฐาน OWASP Top 10
- ตรวจสอบว่าผ่านมาตรฐาน PCI DSS (ถ้าเกี่ยวข้อง)
- ตรวจสอบว่าผ่านมาตรฐาน GDPR/Privacy Act

---

## Timeline Summary

| Phase | Description | Priority | Duration | Owner |
|-------|-------------|----------|----------|-------|
| Phase 1 | JWT Verification Logic Migration | CRITICAL | 3-4 Days | Backend Team |
| Phase 2 | BFF Architecture Enforcement | HIGH | 5-7 Days | Full Stack Team |
| Phase 3 | Secrets Management | HIGH | 3-4 Days | DevOps + Backend Team |
| Phase 4 | LocalStorage Security | MEDIUM | 3-4 Days | Frontend Team |
| Phase 5 | Testing & Validation | HIGH | 3-4 Days | QA Team |

**Total Timeline: (ไม่มีก็ได้  เพราะ  เราไม่ได้โค้ดมือ  เราใช้ AI  วิเคราะ เเละ โค้ด)** 2-3 Weeks

---

## Risk Assessment

### High Risk Items
- JWT Verification Logic ใน frontend (CRITICAL)
- Frontend เรียก backend โดยตรง (HIGH)
- Secrets ใน frontend environment (HIGH)

### Medium Risk Items
- Hardcoded API key (MEDIUM)
- LocalStorage ที่เก็บข้อมูลสำคัญ (MEDIUM)

### Low Risk Items
- Email ใน localStorage สำหรับ "Remember Me" (LOW)

---

## Success Criteria

### Security Criteria
- ✅ ไม่มี secrets ใน frontend codebase
- ✅ ไม่มี frontend เรียก backend โดยตรง
- ✅ JWT verification ทั้งหมดอยู่ใน backend
- ✅ ใช้ HttpOnly Cookie สำหรับ authentication
- ✅ ไม่มี hardcoded credentials

### Architecture Criteria
- ✅ ทุก request ผ่าน BFF (Next.js Route Handlers)
- ✅ Authentication/authorization enforce ทุก layer
- ✅ Workspace context enforce ทุก layer
- ✅ ไม่มี direct database access จาก frontend

### Compliance Criteria
- ✅ ผ่าน OWASP Top 10
- ✅ ผ่าน Security Audit
- ✅ ผ่าน Penetration Testing

---

## Rollback Plan

**ถ้าเกิดปัญหาหลังจาก deployment:**

1. **Immediate Rollback:**
   - Revert frontend code กลับไป version ก่อนหน้า
   - Revert backend code กลับไป version ก่อนหน้า

2. **Partial Rollback:**
   - ถ้าเฉพาะ BFF architecture มีปัญหา ให้ revert เฉพาะ Phase 2
   - ถ้าเฉพาะ JWT migration มีปัญหา ให้ revert เฉพาะ Phase 1

3. **Monitoring:**
   - Monitor error rates หลัง deployment
   - Monitor authentication success/failure rates
   - Monitor API response times

---

## References

- OWASP Top 10: https://owasp.org/www-project-top-ten/
- OWASP Authentication Cheat Sheet: https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
- Next.js Security Best Practices: https://nextjs.org/docs/app/building-your-application/configuring/environment-variables
- JWT Best Practices: https://tools.ietf.org/html/rfc8725

---

## Approval

**Reviewed By:** [Security Lead Name]
**Approved By:** [CTO/Engineering Manager Name]
**Date:** [Date]

**Implementation Start Date:** [Date]
**Target Completion Date:** [Date]
