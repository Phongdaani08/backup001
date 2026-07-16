import { NextResponse } from 'next/server'

const BACKEND_URL =
  process.env.RUST_BACKEND_URL ??
  process.env.FASTAPI_CORE_URL ??
  'http://localhost:9080'

export async function GET(request: Request) {
  try {
    const cookieHeader = request.headers.get('cookie') || ''

    // Call Rust backend to get the active session details
    const response = await fetch(`${BACKEND_URL}/api/auth/session`, {
      method: 'GET',
      headers: {
        'Cookie': cookieHeader
      }
    })

    const data = await response.json()

    if (!response.ok) {
      return NextResponse.json({ authenticated: false }, { status: 401 })
    }

    const nextResponse = NextResponse.json({
      authenticated: data.authenticated,
      user: data.user
    })

    // Forward Set-Cookie header if the backend extended the session
    const setCookie = response.headers.get('set-cookie')
    if (setCookie) {
      nextResponse.headers.set('set-cookie', setCookie)
    }

    return nextResponse
  } catch (error) {
    console.error('Session retrieval error:', error)
    return NextResponse.json({ authenticated: false }, { status: 401 })
  }
}
