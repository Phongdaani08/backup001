import { NextResponse } from 'next/server'
import { validateEmail } from '@/lib/auth/validation'
import { userDb } from '@/lib/auth/mock-db'
import type { ForgotPasswordRequest, ForgotPasswordResult } from '@/lib/auth/types'

// In-memory rate limiting store (for demo purposes)
// In production, use Redis or similar
const rateLimitStore = new Map<string, { count: number; resetTime: number }>()

/**
 * Rate limiting check.
 * Limits requests to MAX_REQUESTS per WINDOW_MS per IP.
 */
function checkRateLimit(ip: string): boolean {
  const MAX_REQUESTS = parseInt(process.env.FORGOT_PASSWORD_RATE_LIMIT_MAX || '3', 10)
  const WINDOW_MS = parseInt(process.env.FORGOT_PASSWORD_RATE_LIMIT_WINDOW_MS || '600000', 10) // 10 minutes default

  const now = Date.now()
  const record = rateLimitStore.get(ip)

  if (!record || now > record.resetTime) {
    // Reset or create new record
    rateLimitStore.set(ip, { count: 1, resetTime: now + WINDOW_MS })
    return true
  }

  if (record.count >= MAX_REQUESTS) {
    return false
  }

  record.count += 1
  rateLimitStore.set(ip, record)
  return true
}

/**
 * Forgot password endpoint.
 * Features:
 * - Email validation
 * - Rate limiting (configurable via env vars)
 * - Anti-user enumeration (same response whether email exists or not)
 * - Token expiry (simulated, 15 minutes)
 */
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

  // Validate email format
  const emailError = validateEmail(email)
  if (emailError) {
    return NextResponse.json<ForgotPasswordResult>(
      { ok: false, code: 'INVALID_EMAIL', message: emailError },
      { status: 400 },
    )
  }

  // Rate limiting
  const ip = request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip') || 'unknown'
  if (!checkRateLimit(ip)) {
    return NextResponse.json<ForgotPasswordResult>(
      {
        ok: false,
        code: 'RATE_LIMITED',
        message: 'Too many requests. Please try again later.',
      },
      { status: 429 },
    )
  }

  try {
    const TOKEN_EXPIRY_MS = parseInt(process.env.FORGOT_PASSWORD_TOKEN_EXPIRY_MS || '900000', 10) // 15 minutes default

    // Generate cryptographic token (in production, use crypto.randomBytes)
    const token = Buffer.from(`${email}-${Date.now()}-${Math.random()}`).toString('base64')
    const expiresAt = Date.now() + TOKEN_EXPIRY_MS

    // Store token in mock database
    // Anti-user enumeration: we store the token regardless of whether email exists
    // This prevents attackers from knowing which emails are registered
    await userDb.createResetToken(email, token, expiresAt)

    // Generate reset link (in production, this would be sent via email)
    const baseUrl = process.env.NEXT_PUBLIC_APP_URL || 'http://localhost:3000'
    const resetLink = `${baseUrl}/reset-password?token=${token}`

    console.log(`[DEMO] Password reset request for email: ${email}`)
    console.log(`[DEMO] Generated token (expires in ${TOKEN_EXPIRY_MS}ms): ${token}`)
    console.log(`[DEMO] Reset link: ${resetLink}`)

    // In production, you would send an email here using a service like SendGrid, Mailgun, or AWS SES
    // For demo purposes, we return the reset link in the response

    // Anti-user enumeration: always return success message
    // whether email exists or not
    return NextResponse.json<ForgotPasswordResult>(
      {
        ok: true,
        message: 'We have sent a password reset link to your email address (if it exists in our system).',
        resetLink, // Demo mode: include reset link in response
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
