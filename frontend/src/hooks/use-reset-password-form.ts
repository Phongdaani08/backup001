'use client'

import { useCallback, useState } from 'react'
import { resetPassword } from '@/lib/auth/auth-service'
import { validatePasswordStrength, validatePasswordMatch } from '@/lib/auth/validation'
import type { ResetPasswordRequest, ResetPasswordResult } from '@/lib/auth/types'

type Status = 'idle' | 'submitting' | 'success' | 'error'

interface UseResetPasswordFormOptions {
  onSuccess?: () => void
}

/**
 * Encapsulates all reset password form state and side effects.
 * Components consume this hook and stay purely presentational.
 * Follows Separation of Logic principle (Rule #2).
 */
export function useResetPasswordForm({ onSuccess }: UseResetPasswordFormOptions = {}) {
  const [token, setToken] = useState('')
  const [newPassword, setNewPassword] = useState('')
  const [confirmPassword, setConfirmPassword] = useState('')
  const [fieldErrors, setFieldErrors] = useState<{
    newPassword?: string
    confirmPassword?: string
  }>({})
  const [formResult, setFormResult] = useState<ResetPasswordResult | null>(null)
  const [status, setStatus] = useState<Status>('idle')

  const setTokenField = useCallback((value: string) => {
    setToken(value)
    setFieldErrors({})
    setFormResult(null)
  }, [])

  const setNewPasswordField = useCallback((value: string) => {
    setNewPassword(value)
    setFieldErrors((prev) => {
      const next = { ...prev }
      delete next.newPassword
      delete next.confirmPassword
      return next
    })
    setFormResult(null)
  }, [])

  const setConfirmPasswordField = useCallback((value: string) => {
    setConfirmPassword(value)
    setFieldErrors((prev) => {
      const next = { ...prev }
      delete next.confirmPassword
      return next
    })
    setFormResult(null)
  }, [])

  const submit = useCallback(async () => {
    // Client-side validation
    const errors: { newPassword?: string; confirmPassword?: string } = {}

    const passwordError = validatePasswordStrength(newPassword)
    if (passwordError) {
      errors.newPassword = passwordError
    }

    const matchError = validatePasswordMatch(newPassword, confirmPassword)
    if (matchError) {
      errors.confirmPassword = matchError
    }

    if (Object.keys(errors).length > 0) {
      setFieldErrors(errors)
      return
    }

    setFieldErrors({})
    setFormResult(null)
    setStatus('submitting')

    const request: ResetPasswordRequest = { token, newPassword }
    const result = await resetPassword(request)

    if (result.ok) {
      setStatus('success')
      setFormResult(result)
      onSuccess?.()
      return
    }

    setStatus('error')
    setFormResult(result)
  }, [token, newPassword, confirmPassword, onSuccess])

  const reset = useCallback(() => {
    setToken('')
    setNewPassword('')
    setConfirmPassword('')
    setFieldErrors({})
    setFormResult(null)
    setStatus('idle')
  }, [])

  return {
    token,
    newPassword,
    confirmPassword,
    fieldErrors,
    formResult,
    status,
    isSubmitting: status === 'submitting',
    isSuccess: status === 'success',
    isError: status === 'error',
    setToken: setTokenField,
    setNewPassword: setNewPasswordField,
    setConfirmPassword: setConfirmPasswordField,
    submit,
    reset,
  }
}
