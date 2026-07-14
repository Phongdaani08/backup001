import { NextResponse } from 'next/server'

// Helper to decode base64url
function base64urlDecode(str: string): string {
  let base64 = str.replace(/-/g, '+').replace(/_/g, '/')
  while (base64.length % 4) {
    base64 += '='
  }
  const binary = atob(base64)
  const bytes = new Uint8Array(binary.length)
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i)
  }
  return new TextDecoder().decode(bytes)
}

// HMAC-SHA256 verification via Web Crypto API (Edge Runtime safe)
async function verifyJwt(token: string): Promise<any | null> {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null

    const [header, payload, signature] = parts
    const message = `${header}.${payload}`

    const secret = process.env.SESSION_SECRET || 'default-session-secret-must-be-32-chars-long'
    const encoder = new TextEncoder()
    const secretKey = await crypto.subtle.importKey(
      'raw',
      encoder.encode(secret),
      { name: 'HMAC', hash: 'SHA-256' },
      false,
      ['verify']
    )

    let base64Sig = signature.replace(/-/g, '+').replace(/_/g, '/')
    while (base64Sig.length % 4) {
      base64Sig += '='
    }
    const sigBytes = new Uint8Array(
      atob(base64Sig)
        .split('')
        .map((c) => c.charCodeAt(0))
    )

    const isValid = await crypto.subtle.verify(
      'HMAC',
      secretKey,
      sigBytes,
      encoder.encode(message)
    )

    if (!isValid) return null

    const decodedPayload = JSON.parse(base64urlDecode(payload))

    const nowSecs = Math.floor(Date.now() / 1000)
    if (decodedPayload.exp < nowSecs) {
      return null // Expired
    }

    return {
      user: {
        id: decodedPayload.sub,
        email: decodedPayload.email,
        name: decodedPayload.name,
        roles: decodedPayload.roles,
        permissions: decodedPayload.permissions
      },
      accessToken: decodedPayload.sid,
      expiresAt: decodedPayload.exp * 1000
    }
  } catch (error) {
    console.error('Failed to verify JWT locally:', error)
    return null
  }
}

/**
 * Get the current session from request cookies by verifying the signed JWT.
 */
export async function getSession(request: Request): Promise<any | null> {
  const cookieHeader = request.headers.get('cookie') || ''
  
  const match = cookieHeader.match(/genbi_session=([^;]+)/)
  if (!match) return null

  const jwt = decodeURIComponent(match[0].split('=')[1])
  return await verifyJwt(jwt)
}

/**
 * Set the secure session cookie on the response.
 */
export async function setSessionCookie(response: NextResponse, sessionData: any): Promise<void> {
  // Cookies are set directly by the Rust backend.
  // This helper is kept as a stub for interface compatibility but is unused in the proxy architecture.
}

/**
 * Clear the session cookie on the response.
 */
export function clearSessionCookie(response: NextResponse) {
  const cookieOptions = {
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'lax' as const,
    path: '/',
    maxAge: 0
  }
  response.cookies.set('genbi_session', '', cookieOptions)
}
