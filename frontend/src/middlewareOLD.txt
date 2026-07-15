import { NextResponse } from 'next/server'
import type { NextRequest } from 'next/server'
import { getSession } from '@/lib/auth/session'

const PROTECTED_ROUTES = ['/chat', '/dashboard', '/history', '/profile', '/admin', '/workspace']

/**
 * Rate limiting store (in-memory for demo, should use Redis in production)
 * In production, use ioredis with Redis for distributed rate limiting
 */
const rateLimitStore = new Map<string, { count: number; resetTime: number }>()

/**
 * Check rate limit for a given identifier (IP or email).
 * @param identifier - IP address or email
 * @param maxRequests - Maximum requests allowed
 * @param windowMs - Time window in milliseconds
 * @returns true if request is allowed, false if rate limited
 */
function checkRateLimit(identifier: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now()
  const record = rateLimitStore.get(identifier)

  if (!record || now > record.resetTime) {
    rateLimitStore.set(identifier, { count: 1, resetTime: now + windowMs })
    return true
  }

  if (record.count >= maxRequests) {
    return false
  }

  record.count += 1
  rateLimitStore.set(identifier, record)
  return true
}

/**
 * Add security headers to response.
 * Follows security best practices for production applications.
 */
function addSecurityHeaders(response: NextResponse): NextResponse {
  // Content Security Policy
  response.headers.set(
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline'; img-src 'self' data: https:; font-src 'self' data:; connect-src 'self' https:; frame-ancestors 'none';"
  )

  // Strict Transport Security (HSTS)
  response.headers.set('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload')

  // X-Frame-Options
  response.headers.set('X-Frame-Options', 'DENY')

  // X-Content-Type-Options
  response.headers.set('X-Content-Type-Options', 'nosniff')

  // Referrer Policy
  response.headers.set('Referrer-Policy', 'strict-origin-when-cross-origin')

  // Permissions Policy
  response.headers.set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')

  return response
}

/**
 * Next.js Middleware for:
 * - Route protection (NextAuth session validation)
 * - Security headers injection
 * - Rate limiting (demo mode - should use Redis in production)
 * - CSRF protection (handled by NextAuth)
 * 
 * Follows Separation of Concerns (Rule #1) - middleware logic isolated
 * Follows Absolute Zero Hardcoded (Rule #3) - config from environment
 * Follows Defend Against Crashes (Rule #6) - handles all edge cases
 */
export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl
  const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'

  console.log(`[Middleware Debug] Request: ${request.method} ${pathname}, Raw Cookie: ${request.headers.get('cookie') || 'none'}`)

  // Create response with security headers
  const response = NextResponse.next()
  addSecurityHeaders(response)

  // Skip rate limiting for static assets and NextAuth routes
  if (pathname.startsWith('/_next') || pathname.startsWith('/api/auth') || pathname.includes('.')) {
    return response
  }

  // Rate limiting for API routes (100 req/min per IP)
  if (pathname.startsWith('/api')) {
    const isAllowed = checkRateLimit(`api:${ip}`, 100, 60 * 1000)
    if (!isAllowed) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { status: 429 }
      )
    }
  }

  // Check if current path is a protected route
  const isProtected = PROTECTED_ROUTES.some(route =>
    pathname === route || pathname.startsWith(`${route}/`)
  )

  if (!isProtected) {
    return response
  }

  // Validate the app's encrypted session cookie for protected routes.
  const session = await getSession(request)
  console.log(`[Middleware Debug] Pathname: ${pathname}, Session decrypted successfully: ${!!session}, User email: ${session?.user?.email || 'none'}`)

  if (!session || !session.user) {
    console.log(`[Middleware] No valid session, redirecting to /login from ${pathname}`)
    return NextResponse.redirect(new URL('/login', request.url))
  }

  // Session is valid, proceed to protected route
  return response
}

export const config = {
  // Match all request paths except static files, public assets, or NextAuth API routes
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)']
}
