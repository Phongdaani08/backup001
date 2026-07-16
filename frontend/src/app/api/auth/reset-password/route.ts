import { NextResponse } from 'next/server'
import type { ResetPasswordRequest, ResetPasswordResult } from '@/lib/auth/types'

const BACKEND_URL =
  process.env.RUST_BACKEND_URL ??
  process.env.FASTAPI_CORE_URL ??
  'http://localhost:9080'

export async function POST(request: Request) {
  let body: Partial<ResetPasswordRequest>

  try {
    body = (await request.json()) as Partial<ResetPasswordRequest>
  } catch {
    return NextResponse.json<ResetPasswordResult>(
      { ok: false, code: 'UNKNOWN', message: 'Malformed request' },
      { status: 400 },
    )
  }

  const token = body.token?.trim() ?? ''
  const newPassword = body.newPassword ?? ''

  if (!token) {
    return NextResponse.json<ResetPasswordResult>(
      { ok: false, code: 'INVALID_TOKEN', message: 'Reset token is required' },
      { status: 400 },
    )
  }

  if (!newPassword) {
    return NextResponse.json<ResetPasswordResult>(
      { ok: false, code: 'WEAK_PASSWORD', message: 'New password is required' },
      { status: 400 },
    )
  }

  try {
    // Get client IP and User Agent to forward to backend
    const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || '127.0.0.1'
    const ua = request.headers.get('user-agent') || ''

    const response = await fetch(`${BACKEND_URL}/api/auth/reset-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Forwarded-For': ip,
        'User-Agent': ua
      },
      body: JSON.stringify({ token, password: newPassword })
    })

    const data = await response.json()

    if (!response.ok) {
      return NextResponse.json<ResetPasswordResult>(
        { ok: false, code: 'UNKNOWN', message: data.message || 'Failed to reset password' },
        { status: response.status },
      )
    }

    return NextResponse.json<ResetPasswordResult>(
      {
        ok: true,
        message: data.message,
      },
      { status: 200 },
    )
  } catch (error: any) {
    console.error('Reset password error:', error.message)
    return NextResponse.json<ResetPasswordResult>(
      {
        ok: false,
        code: 'UNKNOWN',
        message: error.message || 'An error occurred. Please try again.',
      },
      { status: 500 },
    )
  }
}
