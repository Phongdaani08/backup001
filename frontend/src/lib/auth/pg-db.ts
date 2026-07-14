import type { UserDatabase, User, ResetToken } from './mock-db'

const BACKEND_URL = process.env.FASTAPI_CORE_URL ?? 'http://localhost:8000'

class PostgresUserDatabase implements UserDatabase {
  async getUserByEmail(email: string): Promise<User | null> {
    try {
      const response = await fetch(`${BACKEND_URL}/api/auth/user?email=${encodeURIComponent(email)}`, {
        cache: 'no-store'
      })
      if (!response.ok) return null
      const data = await response.json()
      return {
        email: data.email,
        password: '', // Password hash not exposed to frontend
        name: data.name,
        createdAt: Date.now()
      }
    } catch {
      return null
    }
  }

  async updateUserPassword(email: string, newPassword: string): Promise<boolean> {
    try {
      const response = await fetch(`${BACKEND_URL}/api/auth/reset-password`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password: newPassword })
      })
      return response.ok
    } catch {
      return false
    }
  }

  async createResetToken(email: string, token: string, expiresAt: number): Promise<void> {
    // Handled directly on the backend's forgot-password endpoint
  }

  async validateResetToken(token: string): Promise<ResetToken | null> {
    try {
      const response = await fetch(`${BACKEND_URL}/api/auth/reset-password/validate`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token })
      })
      if (!response.ok) return null
      const data = await response.json()
      return {
        token: data.token,
        email: data.email,
        expiresAt: data.expiresAt,
        createdAt: data.createdAt,
        used: data.used
      }
    } catch {
      return null
    }
  }

  async markTokenAsUsed(token: string): Promise<void> {
    // Handled directly on the backend's reset-password endpoint
  }
}

export const postgresDb = new PostgresUserDatabase()
