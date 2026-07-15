import assert from 'assert'
import { getSession } from './session'

const SECRET = process.env.SESSION_SECRET || 'default-session-secret-must-be-32-chars-long'

// Helper to construct a request-like object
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

// Helper to sign JWT in Web Crypto for tests
async function signJwtForTest(payload: any, secret: string): Promise<string> {
  const encoder = new TextEncoder()
  const header = { alg: 'HS256', typ: 'JWT' }
  
  const b64url = (json: any) =>
    btoa(JSON.stringify(json))
      .replace(/=/g, '')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')

  const headerB64 = b64url(header)
  const payloadB64 = b64url(payload)
  const message = `${headerB64}.${payloadB64}`

  const secretKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(secret),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign']
  )

  const signature = await crypto.subtle.sign(
    'HMAC',
    secretKey,
    encoder.encode(message)
  )

  const sigB64 = btoa(String.fromCharCode(...new Uint8Array(signature)))
    .replace(/=/g, '')
    .replace(/\+/g, '-')
    .replace(/\//g, '_')

  return `${message}.${sigB64}`
}

async function runTests() {
  console.log('--- STARTING JWT SESSION UNIT TESTS ---')

  try {
    const originalUser = {
      sub: 'user-uuid-1234',
      email: 'test@company.com',
      name: 'Test User',
      roles: ['user'],
      permissions: ['chat:read'],
      sid: 'session-uuid-5678',
      exp: Math.floor(Date.now() / 1000) + 120 // valid for 2 minutes
    }

    // Test Case 1: Valid JWT token verification
    console.log('Test 1: Verification of a valid signed JWT session cookie...')
    const jwt = await signJwtForTest(originalUser, SECRET)
    const req = makeRequest(`genbi_session=${jwt}`)
    const session = await getSession(req)

    assert.ok(session, 'Session should be valid')
    assert.strictEqual(session.user.id, originalUser.sub, 'User ID should match sub claim')
    assert.strictEqual(session.user.email, originalUser.email, 'User email should match')
    assert.strictEqual(session.accessToken, originalUser.sid, 'Access token should match session ID (sid)')
    console.log('✓ Test 1 passed')

    // Test Case 2: Verification of expired JWT token
    console.log('Test 2: Verification of an expired JWT session cookie...')
    const expiredUser = {
      ...originalUser,
      exp: Math.floor(Date.now() / 1000) - 10 // expired 10 seconds ago
    }
    const expiredJwt = await signJwtForTest(expiredUser, SECRET)
    const reqExpired = makeRequest(`genbi_session=${expiredJwt}`)
    const sessionExpired = await getSession(reqExpired)

    assert.strictEqual(sessionExpired, null, 'Expired session should return null')
    console.log('✓ Test 2 passed')

    // Test Case 3: Verification of JWT token with invalid signature
    console.log('Test 3: Verification of a JWT with an invalid signature...')
    const badJwt = await signJwtForTest(originalUser, 'completely-different-wrong-secret-key-xyz')
    const reqBad = makeRequest(`genbi_session=${badJwt}`)
    const sessionBad = await getSession(reqBad)

    assert.strictEqual(sessionBad, null, 'Session with wrong signature should be rejected and return null')
    console.log('✓ Test 3 passed')

    console.log('==================================================')
    console.log('SUCCESS: ALL JWT SESSION HANDLING UNIT TESTS PASSED!')
    console.log('==================================================')
    process.exit(0)
  } catch (err: any) {
    console.error('❌ JWT Session unit test assertion failed:')
    console.error(err)
    process.exit(1)
  }
}

void runTests()
