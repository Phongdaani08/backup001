/**
 * Shared authentication domain types.
 * These describe the contract between the UI, the client service and the API
 * route — no framework or styling concerns live here.
 */

export interface Credentials {
  email: string
  password: string
}

/** Field-level validation errors, keyed by the credential field. */
export type FieldErrors = Partial<Record<keyof Credentials, string>>

/** Reasons a sign-in attempt can be rejected by the server. */
export type LoginErrorCode = 'INVALID_CREDENTIALS' | 'ACCESS_DENIED' | 'UNKNOWN'

export interface LoginSuccess {
  ok: true
  user?: {
    id: string
    email: string
    name: string
    roles: string[]
  }
}

export interface LoginFailure {
  ok: false
  code: LoginErrorCode
  message: string
}

export type LoginResult = LoginSuccess | LoginFailure

// Forgot Password Types
export interface ForgotPasswordRequest {
  email: string
}

export interface ForgotPasswordSuccess {
  ok: true
  message: string
  resetLink?: string // Demo mode: send reset link in response instead of email
}

export interface ForgotPasswordFailure {
  ok: false
  code: ForgotPasswordErrorCode
  message: string
}

export type ForgotPasswordErrorCode = 'INVALID_EMAIL' | 'RATE_LIMITED' | 'UNKNOWN'

export type ForgotPasswordResult = ForgotPasswordSuccess | ForgotPasswordFailure

// Reset Password Types
export interface ResetPasswordRequest {
  token: string
  newPassword: string
}

export interface ResetPasswordSuccess {
  ok: true
  message: string
}

export interface ResetPasswordFailure {
  ok: false
  code: ResetPasswordErrorCode
  message: string
}

export type ResetPasswordErrorCode = 'INVALID_TOKEN' | 'TOKEN_EXPIRED' | 'WEAK_PASSWORD' | 'PASSWORDS_MISMATCH' | 'UNKNOWN'

export type ResetPasswordResult = ResetPasswordSuccess | ResetPasswordFailure
