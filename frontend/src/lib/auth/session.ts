import { NextResponse } from 'next/server'

// ---------------------------------------------------------------------------
// JWT Decode-Only Helpers
// NOTE: Signature verification is intentionally NOT done here.
// The Rust backend is the single source of truth for JWT validation.
// Frontend only decodes the payload to read user identity for UI rendering
// and BFF header injection. Every protected API call is re-verified by
// the backend via the Authorization: Bearer header.
// ---------------------------------------------------------------------------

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

/**
 * Decode a JWT payload without verifying the signature.
 * Verification is handled exclusively by the Rust backend.
 */
function decodeJwtPayload(token: string): any | null {
  try {
    const parts = token.split('.')
    if (parts.length !== 3) return null

    const payload = parts[1]
    const decoded = JSON.parse(base64urlDecode(payload))

    // Reject obviously expired tokens client-side to avoid unnecessary
    // round trips — the backend will also reject them authoritatively.
    const nowSecs = Math.floor(Date.now() / 1000)
    if (typeof decoded.exp === 'number' && decoded.exp < nowSecs) {
      return null
    }

    return {
      user: {
        id: decoded.sub,
        email: decoded.email,
        name: decoded.name,
        roles: decoded.roles ?? [],
        permissions: decoded.permissions ?? [],
      },
      // `sid` is the opaque session token the backend issued;
      // forwarded as Bearer token in every BFF → backend call.
      accessToken: decoded.sid ?? token,
      expiresAt: typeof decoded.exp === 'number' ? decoded.exp * 1000 : null,
    }
  } catch {
    return null
  }
}

/**
 * Read the current session from the request cookie.
 * Decodes the JWT payload only — signature verification is the backend's job.
 */
export async function getSession(request: Request): Promise<any | null> {
  const cookieHeader = request.headers.get('cookie') || ''

  const match = cookieHeader.match(/genbi_session=([^;]+)/)
  if (!match) return null

  const jwt = decodeURIComponent(match[0].split('=')[1])
  return decodeJwtPayload(jwt)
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
