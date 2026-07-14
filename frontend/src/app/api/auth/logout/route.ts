import { NextResponse } from 'next/server'
import { clearSessionCookie } from '@/lib/auth/session'

/**
 * Sign-out endpoint. Clears the secure session cookie.
 */
export async function POST() {
  const response = NextResponse.json({ ok: true })
  clearSessionCookie(response)
  return response
}
