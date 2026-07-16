import { NextResponse } from 'next/server'
import type { ForgotPasswordRequest, ForgotPasswordResult } from '@/lib/auth/types'

const BACKEND_URL =
  process.env.RUST_BACKEND_URL ??
  process.env.FASTAPI_CORE_URL ??
  'http://localhost:9080'

export async function POST(request: Request) {
  let body: Partial<ForgotPasswordRequest>

  try {
    body = (await request.json()) as Partial<ForgotPasswordRequest>
  } catch {
    return NextResponse.json<ForgotPasswordResult>(
      { ok: false, code: 'UNKNOWN', message: 'Malformed request' },
      { status: 400 },
    )
  }

  const email = body.email?.trim() ?? ''
  if (!email) {
    return NextResponse.json<ForgotPasswordResult>(
      { ok: false, code: 'INVALID_EMAIL', message: 'Email address is required' },
      { status: 400 },
    )
  }

  try {
    // Get client IP and User Agent to forward to backend
    const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || '127.0.0.1'
    const ua = request.headers.get('user-agent') || ''

    const response = await fetch(`${BACKEND_URL}/api/auth/forgot-password`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Forwarded-For': ip,
        'User-Agent': ua
      },
      body: JSON.stringify({ email })
    })

    const data = await response.json()

    if (!response.ok) {
      return NextResponse.json<ForgotPasswordResult>(
        { ok: false, code: 'UNKNOWN', message: data.message || 'Failed to request password reset' },
        { status: response.status },
      )
    }

    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
    const resetLink = `${baseUrl}/reset-password?token=${data.token}`

    return NextResponse.json<ForgotPasswordResult>(
      {
        ok: true,
        message: data.message,
        resetLink
      },
      { status: 200 },
    )
  } catch (error: any) {
    console.error('Forgot password error:', error.message)
    return NextResponse.json<ForgotPasswordResult>(
      {
        ok: false,
        code: 'UNKNOWN',
        message: error.message || 'An error occurred. Please try again.',
      },
      { status: 500 },
    )
  }
}
