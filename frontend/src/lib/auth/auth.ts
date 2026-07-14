// Hash Password
// Verify Password
// ตรวจสอบ User ใน PostgreSQL
// ตรวจสอบ Account Lock
// โหลด Role
// บันทึก Audit Log
// จัดการ Session ของ NextAuth
// กำหนดค่า NextAuth

import { NextAuthOptions } from 'next-auth'
import CredentialsProvider from 'next-auth/providers/credentials'
import GoogleProvider from 'next-auth/providers/google'
import * as argon2 from 'argon2'
import { query, getClient } from '@/lib/db'

// Account lockout configuration
const MAX_FAILED_ATTEMPTS = 5
const LOCKOUT_DURATION_MS = 10 * 60 * 1000 // 10 minutes

// ใช้ Argon2id เข้ารหัส Password
// ใช้ตอนสมัครสมาชิกหรือเปลี่ยนรหัสผ่าน
export async function hashPassword(password: string): Promise<string> {
  return await argon2.hash(password, {
    type: argon2.argon2id,
    memoryCost: 65536,
    timeCost: 3,
    parallelism: 4,
  })
}

// ตรวจว่ารหัสผ่านที่กรอกมาตรงกับ Hash ใน Database หรือไม่
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  try {
    return await argon2.verify(hash, password)
  } catch {
    return false
  }
}

// Login ผิดเกิน 5 ครั้งหรือยัง
// ยังอยู่ในช่วง Lock 10 นาทีหรือไม่
// ตรวจสอบ (Check)
async function isAccountLocked(email: string): Promise<boolean> {
  const users = await query(
    'SELECT failed_login_attempts, lockout_until FROM users WHERE email = $1',
    [email]
  )

  if (users.length === 0) {
    return false
  }

  const user = users[0]
  
  // Check if lockout has expired
  if (user.lockout_until && new Date(user.lockout_until) > new Date()) {
    return true
  }

  // Reset failed attempts if lockout expired
  if (user.failed_login_attempts >= MAX_FAILED_ATTEMPTS) {
    await query(
      'UPDATE users SET failed_login_attempts = 0, lockout_until = NULL WHERE email = $1',
      [email]
    )
  }

  return false
}

// ผิดครบ 5 ครั้ง  จะ ล็อค
// แก้ไขข้อมูล (Update)
async function incrementFailedAttempts(email: string): Promise<void> {
  const users = await query(
    'SELECT failed_login_attempts FROM users WHERE email = $1',
    [email]
  )

  if (users.length === 0) {
    return
  }

  const user = users[0]
  const newAttempts = user.failed_login_attempts + 1

  if (newAttempts >= MAX_FAILED_ATTEMPTS) {
    const lockoutUntil = new Date(Date.now() + LOCKOUT_DURATION_MS)
    await query(
      'UPDATE users SET failed_login_attempts = $1, lockout_until = $2 WHERE email = $3',
      [newAttempts, lockoutUntil, email]
    )
  } else {
    await query(
      'UPDATE users SET failed_login_attempts = $1 WHERE email = $2',
      [newAttempts, email]
    )
  }
}

// Login สำเร็จ

// ↓

// รีเซ็ต
async function resetFailedAttempts(email: string): Promise<void> {
  await query(
    'UPDATE users SET failed_login_attempts = 0, lockout_until = NULL WHERE email = $1',
    [email]
  )
}

export type AuthFailureCode = 'LOCKED' | 'INVALID_CREDENTIALS' | 'DISABLED'

export class AuthenticationError extends Error {
  constructor(
    message: string,
    public readonly code: AuthFailureCode = 'INVALID_CREDENTIALS',
  ) {
    super(message)
    this.name = 'AuthenticationError'
  }
}

export interface AuthenticatedUser {
  id: string
  email: string
  name: string
  image: string | null
  roles: string[]
}

async function getUserRoles(userId: string): Promise<string[]> {
  const roles = await query<{ role_name: string }>(
    `SELECT r.name as role_name
     FROM user_workspaces uw
     JOIN roles r ON uw.role_id = r.id
     WHERE uw.user_id = $1`,
    [userId],
  )

  return [...new Set(roles.map((r) => r.role_name))]
}

// ฟังก์ชันที่ BFF เรียกใช้งานโดยตรง
export async function authenticateWithCredentials(
  email: string,
  password: string,
  ipAddress?: string | null,
  userAgent?: string | null,
): Promise<AuthenticatedUser> {
  // ลบช่องว่าง
  const normalizedEmail = email.trim()
  // Account ถูก Lock อยู่ไหม
  const locked = await isAccountLocked(normalizedEmail)
  // ถ้า ล้อค จะเข้าเงื่อนไขนี้
  if (locked) {
    // เพื่อเอา id ไปเขียน Audit Log
    const users = await query<{ id: string }>('SELECT id FROM users WHERE email = $1', [normalizedEmail])
    const userId = users[0]?.id || null
// บันทึก
// USER_LOGIN_LOCKOUT
    await query(
      `INSERT INTO audit_logs (user_id, action, ip_address, user_agent, details)
       VALUES ($1, $2, $3, $4, $5)`,
      [userId, 'USER_LOGIN_LOCKOUT', ipAddress || null, userAgent || null, JSON.stringify({ email: normalizedEmail })],
    )

    throw new AuthenticationError(
      'Account is temporarily locked due to too many failed attempts. Please try again later.',
      'LOCKED',
    )
  }
// เช็กว่า
// เจอ User ไหม
  const users = await query<{
    id: string
    email: string
    password_hash: string
    name: string
    image: string | null
    is_active: boolean
  }>(
    'SELECT id, email, password_hash, name, image, is_active FROM users WHERE email = $1',
    [normalizedEmail],
  )
// Email ไม่มีในระบบ
  if (users.length === 0) {
    // เขียน Audit
    // USER_LOGIN_FAILED
    await incrementFailedAttempts(normalizedEmail)
    await query(
      `INSERT INTO audit_logs (user_id, action, ip_address, user_agent, details)
       VALUES ($1, $2, $3, $4, $5)`,
      [null, 'USER_LOGIN_FAILED', ipAddress || null, userAgent || null, JSON.stringify({ email: normalizedEmail, reason: 'user_not_found' })],
    )
    throw new AuthenticationError('Invalid email or password')
  }

  const user = users[0]
// ถ้า เจอ User แต่ ปิดใช้งาน
  if (user.is_active === false) {
    await query(
      `INSERT INTO audit_logs (user_id, action, ip_address, user_agent, details)
       VALUES ($1, $2, $3, $4, $5)`,
      [user.id, 'USER_LOGIN_DISABLED', ipAddress || null, userAgent || null, JSON.stringify({ email: normalizedEmail })],
    )
    throw new AuthenticationError(
      'Account has been disabled. Please contact admin.',
      'DISABLED',
    )
  }
// password_hash ว่ามี password ไหม
  if (!user.password_hash) {
    await query(
      `INSERT INTO audit_logs (user_id, action, ip_address, user_agent, details)
       VALUES ($1, $2, $3, $4, $5)`,
      [user.id, 'USER_LOGIN_FAILED', ipAddress || null, userAgent || null, JSON.stringify({ email: normalizedEmail, reason: 'no_password' })],
    )
    throw new AuthenticationError('Invalid email or password')
  }
// ตรวจรหัสผ่าน  เทียบกับ hash
  const isValid = await verifyPassword(password, user.password_hash)
  if (!isValid) {
    await incrementFailedAttempts(normalizedEmail)
    await query(
      `INSERT INTO audit_logs (user_id, action, ip_address, user_agent, details)
       VALUES ($1, $2, $3, $4, $5)`,
      [user.id, 'USER_LOGIN_FAILED', ipAddress || null, userAgent || null, JSON.stringify({ email: normalizedEmail, reason: 'incorrect_password' })],
    )
    throw new AuthenticationError('Invalid email or password')
  }
// รีเซ็ต
  await resetFailedAttempts(normalizedEmail)
// โหลด Role
  const roles = await getUserRoles(user.id)

  await query(
    `INSERT INTO audit_logs (user_id, action, ip_address, user_agent, details)
     VALUES ($1, $2, $3, $4, $5)`,
    [user.id, 'USER_LOGIN', ipAddress || null, userAgent || null, JSON.stringify({ provider: 'credentials' })],
  )

// ข้อมูลนี้จะถูกส่งกลับไปหา
// route.ts
  return {
    id: user.id,
    email: user.email,
    name: user.name,
    image: user.image,
    roles: roles.length > 0 ? roles : ['viewer'],
  }
}
// จากนั้น route.ts จะนำข้อมูลนี้ไปสร้าง Session และตั้ง Session Cookie ก่อนส่ง Response กลับไปยัง Frontend

/**
 * Custom PostgreSQL adapter for NextAuth sessions.
 */
const customAdapter = {
  async createSession(session: any) {
    const client = await getClient()
    try {
      await client.query('BEGIN')
      
      const result = await client.query(
        `INSERT INTO sessions (session_token, user_id, expires_at, last_activity, ip_address, user_agent)
         VALUES ($1, $2, $3, NOW(), $4, $5)
         RETURNING *`,
        [session.sessionToken, session.userId, session.expires, session.ipAddress || null, session.userAgent || null]
      )
      
      await client.query('COMMIT')
      return result.rows[0]
    } catch (error) {
      await client.query('ROLLBACK')
      throw error
    } finally {
      client.release()
    }
  },

  async getSession(sessionToken: string) {
    const sessions = await query(
      `SELECT * FROM sessions 
       WHERE session_token = $1 AND expires_at > NOW() AND revoked_at IS NULL`,
      [sessionToken]
    )
    return sessions[0] || null
  },

  async updateSession(session: any) {
    await query(
      `UPDATE sessions 
       SET expires_at = $1, last_activity = NOW()
       WHERE session_token = $2`,
      [session.expires, session.sessionToken]
    )
    return session
  },

  async deleteSession(sessionToken: string) {
    await query(
      'UPDATE sessions SET revoked_at = NOW() WHERE session_token = $1',
      [sessionToken]
    )
  },
}

/**
 * NextAuth configuration options.
 */
export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'credentials',
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Password', type: 'password' }
      },
      async authorize(credentials: any, req: any) {
        if (!credentials?.email || !credentials?.password) {
          throw new Error('Email and password are required')
        }

        const ipAddress = req?.headers?.['x-forwarded-for'] || req?.headers?.['x-real-ip'] || null
        const userAgent = req?.headers?.['user-agent'] || null

        const user = await authenticateWithCredentials(
          credentials.email,
          credentials.password,
          ipAddress,
          userAgent,
        )

        return {
          id: user.id,
          email: user.email,
          name: user.name,
          image: user.image,
        }
      }
    }),
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID || '',
      clientSecret: process.env.GOOGLE_CLIENT_SECRET || '',
    }),
  ],

  adapter: customAdapter as any,

  session: {
    strategy: 'database',
    maxAge: 30 * 60, // 30 minutes
    updateAge: 15 * 60, // Update session every 15 minutes
  },

  pages: {
    signIn: '/login',
    error: '/login',
  },

  callbacks: {
    async session({ session, user }: any) {
      if (session.user) {
        session.user.id = user.id
        
        // Fetch user's roles and permissions dynamically
        const roles = await query(
          `SELECT r.name as role_name, p.code as permission_code
           FROM user_workspaces uw
           JOIN roles r ON uw.role_id = r.id
           LEFT JOIN role_permissions rp ON r.id = rp.role_id
           LEFT JOIN permissions p ON rp.permission_id = p.id
           WHERE uw.user_id = $1`,
          [user.id]
        )

        const roleNames = [...new Set(roles.map((r: any) => r.role_name))]
        const permissionCodes = [...new Set(roles.map((r: any) => r.permission_code).filter(Boolean))]

        session.user.roles = roleNames
        session.user.permissions = permissionCodes
      }
      return session
    },

    async jwt({ token, user }: any) {
      if (user) {
        token.id = user.id
      }
      return token
    },
  },

  events: {
    async signIn({ user, account }: any) {
      // Log successful login to audit table
      await query(
        `INSERT INTO audit_logs (user_id, action, details)
         VALUES ($1, $2, $3)`,
        [user.id, 'USER_LOGIN', JSON.stringify({ provider: account?.provider })]
      )
    },
  },
}
