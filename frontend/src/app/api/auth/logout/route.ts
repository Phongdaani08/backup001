import { NextResponse } from 'next/server'

const BACKEND_URL =
  process.env.RUST_BACKEND_URL ??
  process.env.FASTAPI_CORE_URL ??
  'http://localhost:9080'

export async function POST(request: Request) {
  try {
    const cookieHeader = request.headers.get('cookie') || ''
    const ipAddress = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || '127.0.0.1'
    const userAgent = request.headers.get('user-agent') || ''

    // Call Rust backend to delete session and audit log
    const response = await fetch(`${BACKEND_URL}/api/auth/logout`, {
      method: 'POST',
      headers: {
        'Cookie': cookieHeader,
        'X-Forwarded-For': ipAddress,
        'User-Agent': userAgent
      }
    })

    const nextResponse = NextResponse.json({ ok: true })
    
    // Forward Set-Cookie header (which expires the cookie immediately)
    const setCookie = response.headers.get('set-cookie')
    if (setCookie) {
      nextResponse.headers.set('set-cookie', setCookie)
    } else {
      // Fallback local clear in case backend fails
      nextResponse.headers.set('set-cookie', 'genbi_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0')
    }

    return nextResponse
  } catch (error) {
    console.error('Logout error:', error)
    // Fallback: make sure browser cookie gets cleared anyway
    const fallbackResponse = NextResponse.json({ ok: true })
    fallbackResponse.headers.set('set-cookie', 'genbi_session=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0')
    return fallbackResponse
  }
}
