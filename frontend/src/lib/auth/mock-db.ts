/**
 * Mock Database for Authentication
 * 
 * This is an in-memory database abstraction layer for demo purposes.
 * In production, this would be replaced with real database calls (PostgreSQL, MongoDB, etc.)
 * 
 * The interface is designed to be easily swappable with a real database implementation.
 */

export interface User {
  email: string
  password: string // In production, this should be a hashed password
  name: string
  createdAt: number
}

export interface ResetToken {
  token: string
  email: string
  expiresAt: number
  createdAt: number
  used: boolean
}

// In-memory stores (for demo purposes)
const users: Map<string, User> = new Map()
const resetTokens: Map<string, ResetToken> = new Map()

// Initialize with demo user
const DEMO_EMAIL = process.env.AUTH_DEMO_EMAIL || 'admin@company.com'
const DEMO_PASSWORD = process.env.AUTH_DEMO_PASSWORD || 'command-center'

users.set(DEMO_EMAIL, {
  email: DEMO_EMAIL,
  password: DEMO_PASSWORD,
  name: DEMO_EMAIL.split('@')[0],
  createdAt: Date.now(),
})

/**
 * Database Interface for User Operations
 * This interface defines the contract that any database implementation must follow.
 */
export interface UserDatabase {
  getUserByEmail(email: string): Promise<User | null>
  updateUserPassword(email: string, newPassword: string): Promise<boolean>
  createResetToken(email: string, token: string, expiresAt: number): Promise<void>
  validateResetToken(token: string): Promise<ResetToken | null>
  markTokenAsUsed(token: string): Promise<void>
}

/**
 * Mock Database Implementation
 * Implements the UserDatabase interface using in-memory stores.
 */
class MockUserDatabase implements UserDatabase {
  async getUserByEmail(email: string): Promise<User | null> {
    // Simulate database delay
    await this.simulateDelay()
    return users.get(email) || null
  }

  async updateUserPassword(email: string, newPassword: string): Promise<boolean> {
    await this.simulateDelay()
    const user = users.get(email)
    if (!user) {
      return false
    }
    
    // In production, this should hash the password before storing
    user.password = newPassword
    users.set(email, user)
    return true
  }

  async createResetToken(email: string, token: string, expiresAt: number): Promise<void> {
    await this.simulateDelay()
    const resetToken: ResetToken = {
      token,
      email,
      expiresAt,
      createdAt: Date.now(),
      used: false,
    }
    resetTokens.set(token, resetToken)
  }

  async validateResetToken(token: string): Promise<ResetToken | null> {
    await this.simulateDelay()
    const resetToken = resetTokens.get(token)
    
    if (!resetToken) {
      return null
    }
    
    // Check if token is expired
    if (Date.now() > resetToken.expiresAt) {
      return null
    }
    
    // Check if token is already used
    if (resetToken.used) {
      return null
    }
    
    return resetToken
  }

  async markTokenAsUsed(token: string): Promise<void> {
    await this.simulateDelay()
    const resetToken = resetTokens.get(token)
    if (resetToken) {
      resetToken.used = true
      resetTokens.set(token, resetToken)
    }
  }

  private async simulateDelay(): Promise<void> {
    // Simulate database latency (10-50ms)
    const delay = Math.random() * 40 + 10
    await new Promise(resolve => setTimeout(resolve, delay))
  }
}

// Export singleton instance
export const mockDb = new MockUserDatabase()

import { postgresDb } from './pg-db'

/**
 * Export the database instance as the default implementation.
 * In production, this would be replaced with a real database implementation.
 */
export const userDb: UserDatabase = postgresDb

