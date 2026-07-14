import { NextResponse } from 'next/server'
import { validatePasswordStrength } from '@/lib/auth/validation'
import { userDb } from '@/lib/auth/mock-db'
import type { ResetPasswordRequest, ResetPasswordResult } from '@/lib/auth/types'

/**
 * Reset password endpoint.
 * Features:
 * - Token validation (checks expiry and usage)
 * - Password strength validation
 * - Updates password in mock database
 * - Marks token as used after successful reset
 * - Ready for real database integration
 */
export async function POST(request: Request) {
  let body: Partial<ResetPasswordRequest>

  try {
    body = (await request.json()) as Partial<ResetPasswordRequest>
  } catch {
    return NextResponse.json<ResetPasswordResult>(
      { ok: false, code: 'UNKNOWN', message: 'Malformed request' },
      { status: 400 },
    )
  }

  const token = body.token?.trim() ?? ''
  const newPassword = body.newPassword ?? ''

  // Validate token presence
  if (!token) {
    return NextResponse.json<ResetPasswordResult>(
      { ok: false, code: 'INVALID_TOKEN', message: 'Reset token is required' },
      { status: 400 },
    )
  }

  // Validate password presence
  if (!newPassword) {
    return NextResponse.json<ResetPasswordResult>(
      { ok: false, code: 'WEAK_PASSWORD', message: 'New password is required' },
      { status: 400 },
    )
  }

  // Validate password strength
  const passwordError = validatePasswordStrength(newPassword)
  if (passwordError) {
    return NextResponse.json<ResetPasswordResult>(
      { ok: false, code: 'WEAK_PASSWORD', message: passwordError },
      { status: 400 },
    )
  }

  try {
    // Validate token with mock database
    const resetToken = await userDb.validateResetToken(token)

    if (!resetToken) {
      return NextResponse.json<ResetPasswordResult>(
        {
          ok: false,
          code: 'INVALID_TOKEN',
          message: 'Invalid or expired reset token. Please request a new password reset link.',
        },
        { status: 400 },
      )
    }

    // Update user password in mock database
    const passwordUpdated = await userDb.updateUserPassword(resetToken.email, newPassword)

    if (!passwordUpdated) {
      return NextResponse.json<ResetPasswordResult>(
        {
          ok: false,
          code: 'UNKNOWN',
          message: 'Failed to update password. Please try again.',
        },
        { status: 500 },
      )
    }

    // Mark token as used to prevent reuse
    await userDb.markTokenAsUsed(token)

    console.log(`[DEMO] Password reset successful for email: ${resetToken.email}`)

    return NextResponse.json<ResetPasswordResult>(
      {
        ok: true,
        message: 'Your password has been reset successfully. You can now log in with your new password.',
      },
      { status: 200 },
    )
  } catch (error: any) {
    console.error('Reset password error:', error.message)
    return NextResponse.json<ResetPasswordResult>(
      {
        ok: false,
        code: 'UNKNOWN',
        message: error.message || 'An error occurred. Please try again.',
      },
      { status: 500 },
    )
  }
}
