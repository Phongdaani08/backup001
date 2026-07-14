import { NextResponse } from 'next/server'
import { getSession, setSessionCookie } from '@/lib/auth/session'

/**
 * Endpoint to retrieve the active session's user profile details.
 * Safe to call from client-side components to check authentication state.
 * Automatically performs session extension if it is close to expiry.
 */
export async function GET(request: Request) {
  const session = getSession(request)

  if (!session) {
    return NextResponse.json({ authenticated: false }, { status: 401 })
  }

  const now = Date.now()
  // Extend session if it expires in less than 5 minutes (300000 ms)
  const isExpiringSoon = session.expiresAt - now < 300000

  if (isExpiringSoon) {
    // Construct updated session data by extending expiresAt by 30 minutes
    const updatedSessionData = {
      ...session,
      expiresAt: Date.now() + 30 * 60 * 1000 // 30 minutes
    }

    const response = NextResponse.json({
      authenticated: true,
      user: session.user
    })

    // Update secure encrypted HttpOnly cookie
    setSessionCookie(response, updatedSessionData)
    return response
  }

  return NextResponse.json({
    authenticated: true,
    user: session.user
  })
}


