import { query } from '@/lib/db'
import { hashPassword } from '@/lib/auth/auth'
import type { UserDatabase, User, ResetToken } from './mock-db'

class PostgresUserDatabase implements UserDatabase {
  async getUserByEmail(email: string): Promise<User | null> {
    const rows = await query<{ email: string; password_hash: string; name: string }>(
      'SELECT email, password_hash, name FROM users WHERE email = $1',
      [email.trim()]
    )
    if (rows.length === 0) return null
    const row = rows[0]
    return {
      email: row.email,
      password: row.password_hash || '',
      name: row.name,
      createdAt: Date.now(), // dummy for interface compatibility
    }
  }

  async updateUserPassword(email: string, newPassword: string): Promise<boolean> {
    const hashedPassword = await hashPassword(newPassword)
    const rows = await query<{ id: string }>(
      'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE email = $2 RETURNING id',
      [hashedPassword, email.trim()]
    )
    return rows.length > 0
  }

  async createResetToken(email: string, token: string, expiresAt: number): Promise<void> {
    await query(
      `INSERT INTO password_reset_tokens (token, email, expires_at)
       VALUES ($1, $2, $3)`,
      [token, email.trim(), new Date(expiresAt)]
    )
  }

  async validateResetToken(token: string): Promise<ResetToken | null> {
    const rows = await query<{
      token: string
      email: string
      expires_at: string
      created_at: string
      used: boolean
    }>(
      `SELECT token, email, expires_at, created_at, used
       FROM password_reset_tokens
       WHERE token = $1`,
      [token]
    )

    if (rows.length === 0) return null
    const row = rows[0]

    return {
      token: row.token,
      email: row.email,
      expiresAt: new Date(row.expires_at).getTime(),
      createdAt: new Date(row.created_at).getTime(),
      used: row.used,
    }
  }

  async markTokenAsUsed(token: string): Promise<void> {
    await query(
      'UPDATE password_reset_tokens SET used = true WHERE token = $1',
      [token]
    )
  }
}

export const postgresDb = new PostgresUserDatabase()
