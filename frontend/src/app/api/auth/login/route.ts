import { NextResponse } from 'next/server'
import type { Credentials, LoginResult } from '@/lib/auth/types'

const BACKEND_URL =
  process.env.RUST_BACKEND_URL ??
  process.env.FASTAPI_CORE_URL ??
  'http://localhost:9080'

export async function POST(request: Request) {
  let body: Partial<Credentials>

  try {
    body = (await request.json()) as Partial<Credentials>
  } catch {
    return NextResponse.json<LoginResult>(
      { ok: false, code: 'UNKNOWN', message: 'Malformed request' },
      { status: 400 },
    )
  }

  const credentials: Credentials = {
    email: body.email?.trim() ?? '',
    password: body.password ?? '',
  }

  if (!credentials.email || !credentials.password) {
    return NextResponse.json<LoginResult>(
      { ok: false, code: 'INVALID_CREDENTIALS', message: 'Email and password are required' },
      { status: 400 },
    )
  }

  try {
    const ipAddress = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || '127.0.0.1'
    const userAgent = request.headers.get('user-agent') || ''

    const response = await fetch(`${BACKEND_URL}/api/auth/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Forwarded-For': ipAddress,
        'User-Agent': userAgent
      },
      body: JSON.stringify(credentials)
    })

    const data = await response.json()

    if (!response.ok) {
      const isForbidden = response.status === 403
      return NextResponse.json<LoginResult>(
        {
          ok: false,
          code: isForbidden ? 'ACCESS_DENIED' : 'INVALID_CREDENTIALS',
          message: data.message || 'Authentication failed',
        },
        { status: response.status },
      )
    }

    // Proxy/Forward Set-Cookie headers
    const nextResponse = NextResponse.json<LoginResult>({ ok: true, user: data.user }, { status: 200 })
    const setCookieHeader = response.headers.get('set-cookie')
    if (setCookieHeader) {
      nextResponse.headers.set('set-cookie', setCookieHeader)
    }

    return nextResponse
  } catch (error: any) {
    console.error('Authentication error:', error)
    return NextResponse.json<LoginResult>(
      {
        ok: false,
        code: 'UNKNOWN',
        message: 'Unable to connect to the authentication service.',
      },
      { status: 500 },
    )
  }
}
