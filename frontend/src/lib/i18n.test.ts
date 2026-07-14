/**
 * Unit Tests: Translation Dictionary Key Consistency
 *
 * Verifies that:
 *   1. Both messages/en.json and messages/th.json contain identical keys.
 *   2. Checks for nesting structural consistency.
 *
 * Run: npx tsx src/lib/i18n.test.ts
 */

import assert from 'node:assert/strict'
import fs from 'fs'
import path from 'path'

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

// Helper to get nested keys
function getDeepKeys(obj: any, prefix = ''): string[] {
  return Object.keys(obj).reduce((res: string[], el: string) => {
    const key = prefix ? `${prefix}.${el}` : el
    if (typeof obj[el] === 'object' && obj[el] !== null && !Array.isArray(obj[el])) {
      res.push(...getDeepKeys(obj[el], key))
    } else {
      res.push(key)
    }
    return res
  }, [])
}

// ---------------------------------------------------------------------------
// TESTS
// ---------------------------------------------------------------------------

console.log('\n📋 Translation Keys Consistency — Unit Tests\n')

test('Translations: en.json and th.json dictionaries are loadable and match structural keys', () => {
  const enPath = path.join(process.cwd(), 'messages', 'en.json')
  const thPath = path.join(process.cwd(), 'messages', 'th.json')

  assert.ok(fs.existsSync(enPath), 'English translation file messages/en.json must exist')
  assert.ok(fs.existsSync(thPath), 'Thai translation file messages/th.json must exist')

  const en = JSON.parse(fs.readFileSync(enPath, 'utf8'))
  const th = JSON.parse(fs.readFileSync(thPath, 'utf8'))

  const enKeys = getDeepKeys(en).sort()
  const thKeys = getDeepKeys(th).sort()

  // Structural check: Compare both arrays of keys
  assert.deepEqual(enKeys, thKeys, 'English and Thai translation dictionaries must have identical keys')
})

test('Translations: verify dynamic ICU plural values are structurally safe', () => {
  const enPath = path.join(process.cwd(), 'messages', 'en.json')
  const en = JSON.parse(fs.readFileSync(enPath, 'utf8'))

  // Check the dynamic string formatting key: shareModal.sharedCount
  const sharedCountStr = en.shareModal?.sharedCount
  assert.ok(sharedCountStr)
  assert.ok(sharedCountStr.includes('{count}'), 'English translation for count must contain variables')

  const thPath = path.join(process.cwd(), 'messages', 'th.json')
  const th = JSON.parse(fs.readFileSync(thPath, 'utf8'))
  const thSharedCountStr = th.shareModal?.sharedCount
  assert.ok(thSharedCountStr)
  assert.ok(thSharedCountStr.includes('{count}'), 'Thai translation for count must contain variables')
})

// ---------------------------------------------------------------------------
// Run all tests
// ---------------------------------------------------------------------------

runAll().catch((err) => {
  console.error('Test runner crashed:', err)
  process.exit(1)
})
