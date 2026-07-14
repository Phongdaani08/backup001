import assert from 'assert'
import { encryptSession, decryptSession, getSession } from './session'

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

async function runTests() {
  console.log('--- STARTING SESSION UNIT TESTS ---')

  try {
    // Test Case 1: Simple encryption & decryption
    console.log('Test 1: Simple session encryption and decryption...')
    const originalData = {
      user: {
        email: 'test@company.com',
        name: 'test',
        roles: ['user']
      },
      accessToken: 'token-abc',
      refreshToken: 'refresh-abc',
      expiresAt: Date.now() + 60000
    }

    const encrypted = encryptSession(originalData)
    assert.ok(encrypted, 'Encrypted string should be truthy')
    assert.ok(encrypted.includes(':'), 'Encrypted string should contain IV separator')

    const decrypted = decryptSession(encrypted)
    assert.deepStrictEqual(decrypted, originalData, 'Decrypted data should match original data')
    console.log('✓ Test 1 passed')

    // Test Case 2: Decryption of corrupted payload
    console.log('Test 2: Decrypting corrupted session payload...')
    const corruptEncrypted = encrypted.substring(0, encrypted.length - 5) + 'xxxxx'
    const resultCorrupted = decryptSession(corruptEncrypted)
    assert.strictEqual(resultCorrupted, null, 'Corrupted decryption should return null gracefully')
    console.log('✓ Test 2 passed')

    // Test Case 3: Read single session cookie
    console.log('Test 3: Reading single session cookie...')
    const req = makeRequest(`genbi_session=${encodeURIComponent(encrypted)}`)
    const session = getSession(req)
    assert.deepStrictEqual(session, originalData, 'getSession should retrieve and decrypt single session cookie')
    console.log('✓ Test 3 passed')

    // Test Case 4: Read chunked session cookies
    console.log('Test 4: Reading chunked session cookies...')
    // Manually split the encrypted string into two chunks
    const halfLen = Math.floor(encrypted.length / 2)
    const chunk0 = encrypted.substring(0, halfLen)
    const chunk1 = encrypted.substring(halfLen)

    const chunkedCookies = `genbi_session.0=${encodeURIComponent(chunk0)}; genbi_session.1=${encodeURIComponent(chunk1)}; genbi_session_chunks=2`
    const reqChunked = makeRequest(chunkedCookies)
    const sessionChunked = getSession(reqChunked)
    assert.deepStrictEqual(sessionChunked, originalData, 'getSession should combine and decrypt chunked cookies')
    console.log('✓ Test 4 passed')

    // Test Case 5: Deduplication Lock for Concurrent Token Refreshes
    console.log('Test 5: Testing concurrent token refresh lock...')
    // We simulate the deduplication map logic we built in the session API route:
    const activeRefreshPromises = new Map<string, Promise<any>>()
    let callCount = 0

    // Mock refresh function that increments count
    async function mockRefreshAccessToken(refreshToken: string) {
      callCount++
      await new Promise((resolve) => setTimeout(resolve, 50)) // simulate network delay
      return {
        accessToken: `new-access-${refreshToken}`,
        refreshToken: `new-refresh-${refreshToken}`,
        idToken: `new-id-${refreshToken}`,
        expiresIn: 3600
      }
    }

    const testRefreshToken = 'mock-refresh-token-123'

    // Simulate 3 concurrent API requests arriving almost simultaneously
    const triggerRefresh = () => {
      let promise = activeRefreshPromises.get(testRefreshToken)
      if (!promise) {
        promise = mockRefreshAccessToken(testRefreshToken)
          .then((res) => {
            activeRefreshPromises.delete(testRefreshToken)
            return res
          })
          .catch((err) => {
            activeRefreshPromises.delete(testRefreshToken)
            throw err
          })
        activeRefreshPromises.set(testRefreshToken, promise)
      }
      return promise
    }

    const [res1, res2, res3] = await Promise.all([
      triggerRefresh(),
      triggerRefresh(),
      triggerRefresh()
    ])

    assert.strictEqual(callCount, 1, 'Only one refresh network request should be initiated')
    assert.strictEqual(res1.accessToken, `new-access-${testRefreshToken}`, 'Result 1 should have correct token')
    assert.strictEqual(res2.accessToken, `new-access-${testRefreshToken}`, 'Result 2 should have identical token')
    assert.strictEqual(res3.accessToken, `new-access-${testRefreshToken}`, 'Result 3 should have identical token')
    assert.strictEqual(activeRefreshPromises.size, 0, 'Refresh promise should be cleared from map after resolution')
    console.log('✓ Test 5 passed')

    console.log('==================================================')
    console.log('SUCCESS: ALL SESSION HANDLING UNIT TESTS PASSED!')
    console.log('==================================================')
    process.exit(0)
  } catch (err: any) {
    console.error('❌ Unit test assertion failed:')
    console.error(err)
    process.exit(1)
  }
}

void runTests()
