/**
 * Seed a default admin and regular user into PostgreSQL for local login testing.
 *
 * Usage:
 *   npm run db:seed
 *
 * Requires DATABASE_URL in .env.local and schema applied via database/schema.sql
 */

import { readFileSync, existsSync } from 'fs'
import { resolve } from 'path'
import { hashPassword } from '../src/lib/auth/auth'
import { query, closePool } from '../src/lib/db'

function loadEnvFile() {
  const envPath = resolve(process.cwd(), '.env.local')
  if (!existsSync(envPath)) return

  const contents = readFileSync(envPath, 'utf8')
  for (const line of contents.split('\n')) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue

    const separatorIndex = trimmed.indexOf('=')
    if (separatorIndex === -1) continue

    const key = trimmed.slice(0, separatorIndex).trim()
    let value = trimmed.slice(separatorIndex + 1).trim()
    if (
      (value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'"))
    ) {
      value = value.slice(1, -1)
    }

    if (!process.env[key]) {
      process.env[key] = value
    }
  }
}

async function main() {
  loadEnvFile()

  // ------------------------------------------------------------------------
  // 1. Seed Admin User
  // ------------------------------------------------------------------------
  const email = process.env.AUTH_DEMO_EMAIL || 'admin@company.com'
  const password = process.env.AUTH_DEMO_PASSWORD || 'command-center'
  const name = email.split('@')[0] || 'Admin'

  console.log('Seeding admin user:', email)

  const passwordHash = await hashPassword(password)

  const users = await query<{ id: string }>(
    `INSERT INTO users (email, password_hash, name)
     VALUES ($1, $2, $3)
     ON CONFLICT (email) DO UPDATE
       SET password_hash = EXCLUDED.password_hash,
           name = EXCLUDED.name,
           updated_at = NOW()
     RETURNING id`,
    [email, passwordHash, name],
  )

  const userId = users[0].id

  const workspaces = await query<{ id: string }>(
    `INSERT INTO workspaces (name, slug, created_by)
     VALUES ($1, $2, $3)
     ON CONFLICT (slug) DO UPDATE SET name = EXCLUDED.name
     RETURNING id`,
    ['Default Workspace', 'default', userId],
  )

  const workspaceId = workspaces[0].id

  const adminRoles = await query<{ id: string }>(
    `SELECT id FROM roles WHERE name = 'admin' LIMIT 1`,
  )

  if (adminRoles.length === 0) {
    throw new Error('Admin role not found. Did you run database/schema.sql?')
  }

  await query(
    `INSERT INTO user_workspaces (user_id, workspace_id, role_id)
     VALUES ($1, $2, $3)
     ON CONFLICT (user_id, workspace_id) DO UPDATE SET role_id = EXCLUDED.role_id`,
    [userId, workspaceId, adminRoles[0].id],
  )

  // ------------------------------------------------------------------------
  // 2. Seed Regular User (สำหรับการเทส Sidebar ของ User ทั่วไป)
  // ------------------------------------------------------------------------
  const userEmail = 'user@company.com'
  const userPassword = 'command-center'
  const userNameString = 'User'

  console.log('Seeding regular user:', userEmail)

  const userPasswordHash = await hashPassword(userPassword)

  const regularUsers = await query<{ id: string }>(
    `INSERT INTO users (email, password_hash, name)
     VALUES ($1, $2, $3)
     ON CONFLICT (email) DO UPDATE
       SET password_hash = EXCLUDED.password_hash,
           name = EXCLUDED.name,
           updated_at = NOW()
     RETURNING id`,
    [userEmail, userPasswordHash, userNameString],
  )

  const regularUserId = regularUsers[0].id

  const viewerRoles = await query<{ id: string }>(
    `SELECT id FROM roles WHERE name = 'viewer' LIMIT 1`,
  )

  if (viewerRoles.length > 0) {
    await query(
      `INSERT INTO user_workspaces (user_id, workspace_id, role_id)
       VALUES ($1, $2, $3)
       ON CONFLICT (user_id, workspace_id) DO UPDATE SET role_id = EXCLUDED.role_id`,
      [regularUserId, workspaceId, viewerRoles[0].id],
    )
  }

  console.log('Done.')
  console.log('--- ADMIN ACCOUNT ---')
  console.log('  Email   :', email)
  console.log('  Password:', password)
  console.log('  Role    : admin')
  console.log('--- USER ACCOUNT ---')
  console.log('  Email   :', userEmail)
  console.log('  Password:', userPassword)
  console.log('  Role    : viewer')
}

main()
  .catch((error) => {
    console.error('Seed failed:', error.message || error)
    process.exitCode = 1
  })
  .finally(async () => {
    await closePool()
  })