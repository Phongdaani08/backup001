import type { Credentials, FieldErrors } from './types'

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/

/**
 * Pure, framework-agnostic validation for the sign-in credentials.
 * Returns a map of field errors; an empty object means the input is valid.
 */
export function validateCredentials(credentials: Credentials): FieldErrors {
  const errors: FieldErrors = {}

  const email = credentials.email.trim()
  if (!email) {
    errors.email = 'Email address is required'
  } else if (!EMAIL_PATTERN.test(email)) {
    errors.email = 'Enter a valid email address'
  }

  if (!credentials.password) {
    errors.password = 'Password is required'
  } else if (credentials.password.length < 6) {
    errors.password = 'Password must be at least 6 characters'
  }

  return errors
}

export function hasErrors(errors: FieldErrors): boolean {
  return Object.keys(errors).length > 0
}

/**
 * Validates email format only.
 * Returns error message if invalid, null if valid.
 */
export function validateEmail(email: string): string | null {
  const trimmedEmail = email.trim()
  if (!trimmedEmail) {
    return 'Email address is required'
  }
  if (!EMAIL_PATTERN.test(trimmedEmail)) {
    return 'Enter a valid email address'
  }
  return null
}

/**
 * Password strength requirements configuration.
 * In production, these would come from environment variables.
 */
interface PasswordStrengthConfig {
  minLength: number
  requireUppercase: boolean
  requireLowercase: boolean
  requireNumber: boolean
  requireSpecial: boolean
}

const DEFAULT_PASSWORD_CONFIG: PasswordStrengthConfig = {
  minLength: 8,
  requireUppercase: true,
  requireLowercase: true,
  requireNumber: true,
  requireSpecial: true,
}

/**
 * Validates password strength based on configuration.
 * Returns error message if invalid, null if valid.
 */
export function validatePasswordStrength(
  password: string,
  config: PasswordStrengthConfig = DEFAULT_PASSWORD_CONFIG,
): string | null {
  if (password.length < config.minLength) {
    return `Password must be at least ${config.minLength} characters`
  }

  if (config.requireUppercase && !/[A-Z]/.test(password)) {
    return 'Password must contain at least one uppercase letter'
  }

  if (config.requireLowercase && !/[a-z]/.test(password)) {
    return 'Password must contain at least one lowercase letter'
  }

  if (config.requireNumber && !/\d/.test(password)) {
    return 'Password must contain at least one number'
  }

  if (config.requireSpecial && !/[!@#$%^&*(),.?":{}|<>]/.test(password)) {
    return 'Password must contain at least one special character'
  }

  return null
}

/**
 * Validates that two passwords match.
 * Returns error message if they don't match, null if they do.
 */
export function validatePasswordMatch(password: string, confirmPassword: string): string | null {
  if (password !== confirmPassword) {
    return 'Passwords do not match'
  }
  return null
}
