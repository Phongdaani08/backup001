/**
 * Unit tests for frontend/src/lib/auth/session.ts
 *
 * Architecture note (decode-only):
 * The frontend no longer verifies JWT signatures. Signature verification is
 * the exclusive responsibility of the Rust backend. The frontend only decodes
 * the payload to read user identity for UI rendering and BFF header injection.
 *
 * These tests therefore verify:
 *   1. A well-formed JWT with a future exp is decoded correctly.
 *   2. An expired JWT (exp in the past) returns null.
 *   3. A malformed / non-JWT cookie returns null.
 *   4. A missing cookie returns null.
 *   5. A JWT signed with a different secret is still decoded (signature is
 *      intentionally NOT checked here — the backend will reject it).
 */

import assert from 'assert'
import { getSession } from './session'

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeRequest(cookies: string) {
  return {
    headers: {
      get: (key: string) => {
        if (key.toLowerCase() === 'cookie') return cookies
        return null
      }
    }
  } as unknown as Request
}

/** Build a JWT with an arbitrary (possibly fake) signature — signature is not
 *  checked by the frontend, so any base64url string works for tests. */
function buildJwt(payload: Record<string, unknown>): string {
  const b64url = (obj: unknown) =>
    btoa(JSON.stringify(obj))
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')

  const header = b64url({ alg: 'HS256', typ: 'JWT' })
  const body   = b64url(payload)
  const fakeSig = 'fakesignature'   // frontend does not verify this
  return `${header}.${body}.${fakeSig}`
}

// ---------------------------------------------------------------------------
// Test runner
// ---------------------------------------------------------------------------

async function runTests() {
  console.log('--- STARTING JWT SESSION UNIT TESTS (decode-only) ---')

  try {
    const basePayload = {
      sub: 'user-uuid-1234',
      email: 'test@company.com',
      name: 'Test User',
      roles: ['user'],
      permissions: ['chat:read'],
      sid: 'session-uuid-5678',
      exp: Math.floor(Date.now() / 1000) + 120, // valid for 2 minutes
    }

    // ------------------------------------------------------------------
    // Test 1: Valid JWT — payload decoded correctly
    // ------------------------------------------------------------------
    console.log('Test 1: Valid JWT is decoded and session fields are populated...')
    const jwt = buildJwt(basePayload)
    const session = await getSession(makeRequest(`genbi_session=${jwt}`))

    assert.ok(session, 'Session should not be null for a valid JWT')
    assert.strictEqual(session.user.id,    basePayload.sub,   'user.id should equal sub claim')
    assert.strictEqual(session.user.email, basePayload.email, 'user.email should match')
    assert.strictEqual(session.accessToken, basePayload.sid,  'accessToken should equal sid claim')
    assert.ok(session.expiresAt > Date.now(), 'expiresAt should be in the future')
    console.log('✓ Test 1 passed')

    // ------------------------------------------------------------------
    // Test 2: Expired JWT — returns null
    // ------------------------------------------------------------------
    console.log('Test 2: Expired JWT returns null...')
    const expiredJwt = buildJwt({ ...basePayload, exp: Math.floor(Date.now() / 1000) - 10 })
    const sessionExpired = await getSession(makeRequest(`genbi_session=${expiredJwt}`))

    assert.strictEqual(sessionExpired, null, 'Expired JWT should return null')
    console.log('✓ Test 2 passed')

    // ------------------------------------------------------------------
    // Test 3: JWT signed with a different secret — still decoded
    // (signature verification is the backend's job, not the frontend's)
    // ------------------------------------------------------------------
    console.log('Test 3: JWT with a different signature is decoded (not rejected by frontend)...')
    const differentSigJwt = buildJwt(basePayload) // fake sig already
    const sessionDiffSig = await getSession(makeRequest(`genbi_session=${differentSigJwt}`))

    assert.ok(sessionDiffSig, 'Frontend should decode JWT regardless of signature — backend will verify')
    assert.strictEqual(sessionDiffSig.user.email, basePayload.email, 'Payload should still be readable')
    console.log('✓ Test 3 passed')

    // ------------------------------------------------------------------
    // Test 4: Malformed cookie (not a JWT) — returns null
    // ------------------------------------------------------------------
    console.log('Test 4: Malformed cookie returns null...')
    const sessionMalformed = await getSession(makeRequest('genbi_session=not-a-jwt'))
    assert.strictEqual(sessionMalformed, null, 'Malformed cookie should return null')
    console.log('✓ Test 4 passed')

    // ------------------------------------------------------------------
    // Test 5: Missing cookie — returns null
    // ------------------------------------------------------------------
    console.log('Test 5: Missing cookie returns null...')
    const sessionMissing = await getSession(makeRequest('other_cookie=value'))
    assert.strictEqual(sessionMissing, null, 'Missing genbi_session cookie should return null')
    console.log('✓ Test 5 passed')

    // ------------------------------------------------------------------
    // Test 6: JWT with missing optional fields — defaults applied
    // ------------------------------------------------------------------
    console.log('Test 6: JWT with missing roles/permissions uses empty-array defaults...')
    const minimalJwt = buildJwt({ sub: 'u1', email: 'a@b.com', sid: 'tok', exp: Math.floor(Date.now() / 1000) + 60 })
    const sessionMinimal = await getSession(makeRequest(`genbi_session=${minimalJwt}`))

    assert.ok(sessionMinimal, 'Minimal JWT should produce a session')
    assert.deepStrictEqual(sessionMinimal.user.roles,       [], 'Missing roles should default to []')
    assert.deepStrictEqual(sessionMinimal.user.permissions, [], 'Missing permissions should default to []')
    console.log('✓ Test 6 passed')

    console.log('==================================================')
    console.log('SUCCESS: ALL JWT SESSION UNIT TESTS PASSED!')
    console.log('==================================================')
    process.exit(0)
  } catch (err: any) {
    console.error('❌ JWT Session unit test assertion failed:')
    console.error(err)
    process.exit(1)
  }
}

void runTests()
