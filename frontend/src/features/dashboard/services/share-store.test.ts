/**
 * Unit Tests: Share Mock Database Store
 *
 * Test coverage:
 *   1. Initial sharing states are seeded properly for a dashboard.
 *   2. Adding invitations saves member, formats names, deduplicates.
 *   3. Role updates are applied correctly.
 *   4. Member deletion works correctly.
 *   5. Toggling public link generates token and expiresAt timestamps.
 *   6. Revoking public link resets token/state.
 *
 * Run: npx tsx src/lib/api/share-store.test.ts
 */

import assert from 'node:assert/strict'
import fs from 'fs'
import path from 'path'
import {
  getShares,
  addInvite,
  updateRole,
  removeMember,
  togglePublicLink,
  revokePublicLink,
} from './share-store'

// ---------------------------------------------------------------------------
// Minimal Test Runner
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
      console.error(`      ${err?.stack ?? err}`)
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

// Ensure clean test database before running
const STORAGE_FILE = path.join(process.cwd(), '.gemini', 'shares-db.json')
function cleanDb() {
  if (fs.existsSync(STORAGE_FILE)) {
    try {
      fs.unlinkSync(STORAGE_FILE)
    } catch {
      // Ignore cleanup failures
    }
  }
}

// ---------------------------------------------------------------------------
// TESTS
// ---------------------------------------------------------------------------

console.log('\n📋 ShareStore — Unit Tests\n')

test('getShares: seeds default mock members list if record is absent', () => {
  cleanDb()
  const record = getShares('test-dashboard')
  
  assert.equal(record.dashboardId, 'test-dashboard')
  assert.equal(record.members.length, 3)
  assert.equal(record.members[0].name, 'Alex Chen')
  assert.equal(record.members[0].role, 'owner')
  assert.equal(record.members[1].name, 'Sarah Jenkins')
  assert.equal(record.members[1].role, 'editor')
  assert.equal(record.publicLink.enabled, false)
})

test('addInvite: adds new invite, formats names from email, and checks duplicates', () => {
  cleanDb()
  const dashboardId = 'test-dashboard'
  
  const member = addInvite(dashboardId, 'john.doe@company.com', 'viewer')
  assert.equal(member.email, 'john.doe@company.com')
  assert.equal(member.name, 'John Doe')
  assert.equal(member.role, 'viewer')

  // Verify it exists in database
  const record = getShares(dashboardId)
  const found = record.members.find((m) => m.email === 'john.doe@company.com')
  assert.ok(found)

  // Verify duplicate check throws error
  assert.throws(() => {
    addInvite(dashboardId, 'john.doe@company.com', 'editor')
  }, /already has access/)
})

test('updateRole: updates access role of an existing member', () => {
  cleanDb()
  const dashboardId = 'test-dashboard'
  
  // Initial state has s.jenkins@revenuepro.io as editor
  updateRole(dashboardId, 's.jenkins@revenuepro.io', 'viewer')
  
  const record = getShares(dashboardId)
  const member = record.members.find((m) => m.email === 's.jenkins@revenuepro.io')
  assert.equal(member?.role, 'viewer')

  // Updating non-existent member throws error
  assert.throws(() => {
    updateRole(dashboardId, 'nonexistent@company.com', 'editor')
  }, /not found/)
})

test('removeMember: evicts member from dashboard', () => {
  cleanDb()
  const dashboardId = 'test-dashboard'

  // Remove Sarah
  removeMember(dashboardId, 's.jenkins@revenuepro.io')

  const record = getShares(dashboardId)
  const found = record.members.find((m) => m.email === 's.jenkins@revenuepro.io')
  assert.equal(found, undefined)

  // Removing non-existent member throws error
  assert.throws(() => {
    removeMember(dashboardId, 's.jenkins@revenuepro.io')
  }, /not found/)
})

test('togglePublicLink: generates token and enables sharing state', () => {
  cleanDb()
  const dashboardId = 'test-dashboard'

  // Enable public link with expiration
  const state = togglePublicLink(dashboardId, true, '2026-11-30T00:00:00.000Z')
  assert.equal(state.enabled, true)
  assert.ok(state.token)
  assert.equal(state.token.startsWith('xyz'), true)
  assert.equal(state.expiresAt, '2026-11-30T00:00:00.000Z')

  // Disable public link
  const state2 = togglePublicLink(dashboardId, false)
  assert.equal(state2.enabled, false)
  assert.ok(state2.token, 'Token should be preserved when toggled off')
})

test('revokePublicLink: clears token and invalidates state', () => {
  cleanDb()
  const dashboardId = 'test-dashboard'

  // Seed token
  togglePublicLink(dashboardId, true)
  
  // Revoke it
  const state = revokePublicLink(dashboardId)
  assert.equal(state.enabled, false)
  assert.equal(state.token, null)
  assert.equal(state.expiresAt, null)
})

// ---------------------------------------------------------------------------
// Run all tests
// ---------------------------------------------------------------------------

runAll().catch((err) => {
  console.error('Test runner crashed:', err)
  process.exit(1)
})
