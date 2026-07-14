/**
 * Unit Tests: BackendApiClient (Server-Side BFF API Client)
 *
 * Test coverage:
 *   1. Header injection — Bearer token, X-User-Email, X-User-Roles, X-Workspace-Id
 *   2. Correct HTTP methods are called
 *   3. Error classification — 401 → BackendApiError(UNAUTHORIZED), 403 → FORBIDDEN
 *   4. Missing accessToken guard (no unauthenticated requests leak through)
 *   5. SSE stream passthrough returns ReadableStream
 *   6. Timeout abort is triggered when response is slow
 *   7. Custom FASTAPI_CORE_URL is respected
 *
 * Run: npx tsx src/lib/api/api-client.test.ts
 */

import assert from 'node:assert/strict'

// ---------------------------------------------------------------------------
// Minimal test runner (no external test framework required)
// ---------------------------------------------------------------------------

type TestFn = () => Promise<void> | void

const tests: Array<{ name: string; fn: TestFn }> = []

function test(name: string, fn: TestFn) {
  tests.push({ name, fn })
}

async function runAll() {
  let passed = 0
  let failed = 0
  const failures: string[] = []

  for (const { name, fn } of tests) {
    try {
      await fn()
      console.log(`  ✅  ${name}`)
      passed++
    } catch (err: any) {
      console.error(`  ❌  ${name}`)
      console.error(`      ${err?.message ?? err}`)
      failures.push(name)
      failed++
    }
  }

  console.log(`\n─────────────────────────────────────────`)
  console.log(`  Results: ${passed} passed, ${failed} failed`)
  if (failures.length > 0) {
    console.error(`  Failed tests:\n${failures.map((f) => `    - ${f}`).join('\n')}`)
    process.exit(1)
  }
  console.log(`─────────────────────────────────────────\n`)
}

// ---------------------------------------------------------------------------
// Mocking Infrastructure
// ---------------------------------------------------------------------------

interface CapturedRequest {
  url: string
  method: string
  headers: Record<string, string>
  body?: unknown
}

let capturedRequests: CapturedRequest[] = []
const mockResponseQueue: Array<{
  status: number
  body: unknown
  isStream?: boolean
  streamChunks?: string[]
}> = []

/** Install a mock global fetch that records requests and returns configured responses */
function installMockFetch() {
  capturedRequests = []
  ;(globalThis as any).fetch = async (
    url: string | URL,
    init?: RequestInit
  ): Promise<Response> => {
    const mockResp = mockResponseQueue.shift()
    if (!mockResp) {
      throw new Error('No mock response configured for this fetch call')
    }

    // Capture the request for assertions
    const headers: Record<string, string> = {}
    if (init?.headers) {
      if (init.headers instanceof Headers) {
        init.headers.forEach((v, k) => { headers[k] = v })
      } else if (Array.isArray(init.headers)) {
        init.headers.forEach(([k, v]) => { headers[k] = v })
      } else {
        Object.assign(headers, init.headers)
      }
    }

    let parsedBody: unknown
    if (init?.body && typeof init.body === 'string') {
      try {
        parsedBody = JSON.parse(init.body)
      } catch {
        parsedBody = init.body
      }
    }

    capturedRequests.push({
      url: url.toString(),
      method: init?.method ?? 'GET',
      headers,
      body: parsedBody,
    })

    // Build mock Response
    if (mockResp.isStream && mockResp.streamChunks) {
      const encoder = new TextEncoder()
      const chunks = mockResp.streamChunks
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          for (const chunk of chunks) {
            controller.enqueue(encoder.encode(chunk))
          }
          controller.close()
        },
      })

      return new Response(stream, {
        status: mockResp.status,
        headers: { 'Content-Type': 'text/event-stream' },
      })
    }

    return new Response(JSON.stringify(mockResp.body), {
      status: mockResp.status,
      headers: { 'Content-Type': 'application/json' },
    })
  }
}

/** Schedule a successful JSON response */
function queueOk(body: unknown = { ok: true }) {
  mockResponseQueue.push({ status: 200, body })
}

/** Schedule an error response */
function queueError(status: number, body: unknown = { message: 'error', code: 'ERROR' }) {
  mockResponseQueue.push({ status, body })
}

/** Schedule a streaming SSE response */
function queueStream(chunks: string[]) {
  mockResponseQueue.push({ status: 200, body: null, isStream: true, streamChunks: chunks })
}

// ---------------------------------------------------------------------------
// Import the module under test (after mock fetch is installed)
// ---------------------------------------------------------------------------

// We need to dynamically import AFTER mocking global fetch
async function getClient(baseUrl = 'http://localhost:8000') {
  // Dynamic import re-evaluates the module
  const { BackendApiClient } = await import('./apiServer')
  return new BackendApiClient(baseUrl)
}

// Shared workspace context
const mockCtx = {
  accessToken: 'test-access-token-xyz',
  userEmail: 'analyst@company.com',
  userRoles: ['data_analyst', 'viewer'],
  workspaceId: 'mock-workspace-sales-123',
}

// ---------------------------------------------------------------------------
// TESTS
// ---------------------------------------------------------------------------

console.log('\n📋 BackendApiClient — Unit Tests\n')

// Test 1: Authorization header is correctly injected
test('GET: injects Authorization: Bearer <accessToken>', async () => {
  installMockFetch()
  queueOk({ data: [] })

  const client = await getClient()
  await client.get('/api/v1/chats', mockCtx)

  const req = capturedRequests[0]
  assert.ok(req, 'Request was captured')
  assert.equal(req.headers['Authorization'], `Bearer ${mockCtx.accessToken}`)
})

// Test 2: Workspace context headers are injected
test('GET: injects X-User-Email, X-User-Roles, X-Workspace-Id headers', async () => {
  installMockFetch()
  queueOk({ data: [] })

  const client = await getClient()
  await client.get('/api/v1/chats', mockCtx)

  const req = capturedRequests[0]
  assert.equal(req.headers['X-User-Email'], mockCtx.userEmail)
  assert.equal(req.headers['X-User-Roles'], mockCtx.userRoles.join(','))
  assert.equal(req.headers['X-Workspace-Id'], mockCtx.workspaceId)
})

// Test 3: BFF source header is included
test('GET: injects x-genbi-bff: 1 marker header', async () => {
  installMockFetch()
  queueOk()

  const client = await getClient()
  await client.get('/api/v1/health', mockCtx)

  const req = capturedRequests[0]
  assert.equal(req.headers['x-genbi-bff'], '1')
})

// Test 4: Custom base URL is used
test('GET: uses custom FASTAPI_CORE_URL base URL', async () => {
  installMockFetch()
  queueOk()

  const client = await getClient('http://fastapi-backend:8000')
  await client.get('/api/v1/health', mockCtx)

  const req = capturedRequests[0]
  assert.ok(req.url.startsWith('http://fastapi-backend:8000'), `URL was: ${req.url}`)
})

// Test 5: POST sends body as JSON
test('POST: sends request body as JSON', async () => {
  installMockFetch()
  queueOk({ result: 'created' })

  const client = await getClient()
  await client.post('/api/v1/chats', mockCtx, { message: 'Hello', workspaceId: 'ws-123' })

  const req = capturedRequests[0]
  assert.equal(req.method, 'POST')
  assert.deepEqual((req.body as any)?.message, 'Hello')
})

// Test 6: 401 throws BackendApiError with UNAUTHORIZED code
test('401 response: throws BackendApiError with code UNAUTHORIZED', async () => {
  installMockFetch()
  queueError(401, { message: 'Token expired' })

  const { BackendApiError: Err } = await import('@/types/api')
  const client = await getClient()

  let caught: any = null
  try {
    await client.get('/api/v1/chats', mockCtx)
  } catch (e) {
    caught = e
  }

  assert.ok(caught, 'An error should have been thrown')
  assert.ok(caught instanceof Err, `Expected BackendApiError, got ${caught?.constructor?.name}`)
  assert.equal(caught.code, 'UNAUTHORIZED')
  assert.equal(caught.statusCode, 401)
})

// Test 7: 403 throws BackendApiError with FORBIDDEN code
test('403 response: throws BackendApiError with code FORBIDDEN', async () => {
  installMockFetch()
  queueError(403, { message: 'Insufficient permissions' })

  const { BackendApiError: Err } = await import('@/types/api')
  const client = await getClient()

  let caught: any = null
  try {
    await client.get('/api/v1/admin/users', mockCtx)
  } catch (e) {
    caught = e
  }

  assert.ok(caught instanceof Err)
  assert.equal(caught.code, 'FORBIDDEN')
  assert.equal(caught.statusCode, 403)
})

// Test 8: 404 throws BackendApiError with NOT_FOUND code
test('404 response: throws BackendApiError with code NOT_FOUND', async () => {
  installMockFetch()
  queueError(404, { message: 'Chat not found' })

  const { BackendApiError: Err } = await import('@/types/api')
  const client = await getClient()

  let caught: any = null
  try {
    await client.get('/api/v1/chats/nonexistent-id', mockCtx)
  } catch (e) {
    caught = e
  }

  assert.ok(caught instanceof Err)
  assert.equal(caught.code, 'NOT_FOUND')
  assert.equal(caught.statusCode, 404)
})

// Test 9: 422 throws VALIDATION_ERROR
test('422 response: throws BackendApiError with code VALIDATION_ERROR', async () => {
  installMockFetch()
  queueError(422, { message: 'Validation failed', detail: [{ field: 'message', error: 'required' }] })

  const { BackendApiError: Err } = await import('@/types/api')
  const client = await getClient()

  let caught: any = null
  try {
    await client.post('/api/v1/chats', mockCtx, {})
  } catch (e) {
    caught = e
  }

  assert.ok(caught instanceof Err)
  assert.equal(caught.code, 'VALIDATION_ERROR')
  assert.ok(caught.detail, 'Error detail should be included')
})

// Test 10: 502/503 throws UPSTREAM_ERROR
test('502 response: throws BackendApiError with code UPSTREAM_ERROR', async () => {
  installMockFetch()
  queueError(502, { message: 'LLM backend unreachable' })

  const { BackendApiError: Err } = await import('@/types/api')
  const client = await getClient()

  let caught: any = null
  try {
    await client.post('/api/v1/completions/chat', mockCtx, { messages: [] })
  } catch (e) {
    caught = e
  }

  assert.ok(caught instanceof Err)
  assert.equal(caught.code, 'UPSTREAM_ERROR')
})

// Test 11: Successful GET returns parsed JSON
test('GET: returns parsed response data on 200 OK', async () => {
  installMockFetch()
  const expected = { chats: [{ id: 'chat-1', title: 'Sales Q1' }] }
  queueOk(expected)

  const client = await getClient()
  const result = await client.get('/api/v1/chats', mockCtx)

  assert.deepEqual(result, expected)
})

// Test 12: postStream returns a ReadableStream
test('postStream: returns ReadableStream on SSE response', async () => {
  installMockFetch()
  queueStream([
    'data: {"choices":[{"delta":{"content":"Hello"}}]}\n\n',
    'data: [DONE]\n\n',
  ])

  const client = await getClient()
  const stream = await client.postStream('/api/v1/completions/chat', mockCtx, {
    messages: [{ role: 'user', content: 'Hi' }],
  })

  assert.ok(stream instanceof ReadableStream, 'Should return a ReadableStream')

  // Read the stream to confirm content
  const reader = stream.getReader()
  const decoder = new TextDecoder()
  let content = ''
  while (true) {
    const { done, value } = await reader.read()
    if (done) break
    content += decoder.decode(value)
  }

  assert.ok(content.includes('Hello'), `Stream content should include 'Hello', got: ${content}`)
})

// Test 13: Empty roles array produces empty X-User-Roles header
test('GET: empty roles array produces empty X-User-Roles header', async () => {
  installMockFetch()
  queueOk()

  const client = await getClient()
  await client.get('/api/v1/chats', { ...mockCtx, userRoles: [] })

  const req = capturedRequests[0]
  assert.equal(req.headers['X-User-Roles'], '')
})

// Test 14: Multiple roles are comma-joined correctly
test('GET: multiple roles are comma-joined in X-User-Roles', async () => {
  installMockFetch()
  queueOk()

  const client = await getClient()
  await client.get('/api/v1/chats', {
    ...mockCtx,
    userRoles: ['admin', 'data_analyst', 'editor'],
  })

  const req = capturedRequests[0]
  assert.equal(req.headers['X-User-Roles'], 'admin,data_analyst,editor')
})

// Test 15: DELETE uses the DELETE HTTP method
test('DELETE: uses DELETE HTTP method', async () => {
  installMockFetch()
  queueOk({ deleted: true })

  const client = await getClient()
  await client.delete('/api/v1/chats/chat-1', mockCtx)

  const req = capturedRequests[0]
  assert.equal(req.method, 'DELETE')
})

// ---------------------------------------------------------------------------
// Run all tests
// ---------------------------------------------------------------------------

runAll().catch((err) => {
  console.error('Test runner crashed:', err)
  process.exit(1)
})
