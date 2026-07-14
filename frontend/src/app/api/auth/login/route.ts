import { NextResponse } from 'next/server'
import { validateCredentials, hasErrors } from '@/lib/auth/validation'
import { setSessionCookie } from '@/lib/auth/session'
import {
  authenticateWithCredentials,
  AuthenticationError,
} from '@/lib/auth/auth'
import type { Credentials, LoginResult } from '@/lib/auth/types'

// รับ Request
// ประมวลผล
// ส่ง Response กลับ
export async function POST(request: Request) {
  let body: Partial<Credentials>

  try {
    // รับข้อมูล JSON จาก Frontend เช่น อีเมล พาสเวิส
    body = (await request.json()) as Partial<Credentials>
  } catch {
    return NextResponse.json<LoginResult>(
      { ok: false, code: 'UNKNOWN', message: 'Malformed request' },
      { status: 400 },
    )
  }
// ตีความข้อมูลที่ได้จาก Frontend ตัดช่องว่าง
  const credentials: Credentials = {
    email: body.email?.trim() ?? '',
    password: body.password ?? '',
  }
// ตรวจสอบข้อมูล เรียกฟังชั่น validateCredentials
  if (hasErrors(validateCredentials(credentials))) {
    return NextResponse.json<LoginResult>(
      {
        ok: false,
        code: 'INVALID_CREDENTIALS',
        message: 'Username or password is not valid',
      },
      { status: 400 },
    )
  }
// อ่านข้อมูลไว้ส่งไป auditlog
  try {
    const ipAddress = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip')
    const userAgent = request.headers.get('user-agent')
// ตรวจสอบกับ Database
    const user = await authenticateWithCredentials(
      credentials.email,
      credentials.password,
      ipAddress,
      userAgent,
    )
// สร้าง Session
    const sessionData = {
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        roles: user.roles,
      },
      accessToken: 'local-session-token',
      refreshToken: 'local-refresh-token',
      idToken: 'local-id-token',
      expiresAt: Date.now() + 30 * 60 * 1000,
    }

    const response = NextResponse.json<LoginResult>({ ok: true }, { status: 200 })
    // สร้าง Cookie
    setSessionCookie(response, sessionData)

    return response
  } catch (error) {
    if (error instanceof AuthenticationError) {
      const isForbidden = error.code === 'LOCKED' || error.code === 'DISABLED'
      return NextResponse.json<LoginResult>(
        {
          ok: false,
          code: isForbidden ? 'ACCESS_DENIED' : 'INVALID_CREDENTIALS',
          message: error.message,
        },
        { status: isForbidden ? 403 : 401 },
      )
    }

    console.error('Authentication error:', error)
    return NextResponse.json<LoginResult>(
      {
        ok: false,
        code: 'UNKNOWN',
        message:
          'Unable to connect to the database. Please check DATABASE_URL and ensure PostgreSQL is running.',
      },
      { status: 500 },
    )
  }
}
