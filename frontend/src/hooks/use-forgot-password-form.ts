'use client'

import { useCallback, useState } from 'react'
import { requestPasswordReset } from '@/lib/auth/auth-service'
import { validateEmail } from '@/lib/auth/validation'
import type { ForgotPasswordRequest, ForgotPasswordResult } from '@/lib/auth/types'

type Status = 'idle' | 'submitting' | 'success' | 'error'

interface UseForgotPasswordFormOptions {
  onSuccess?: () => void
}

/**
 * Encapsulates all forgot password form state and side effects.
 * Components consume this hook and stay purely presentational.
 * Follows Separation of Logic principle (Rule #2).
 */
export function useForgotPasswordForm({ onSuccess }: UseForgotPasswordFormOptions = {}) {
  const [email, setEmail] = useState('')
  const [fieldError, setFieldError] = useState<string | null>(null)
  const [formResult, setFormResult] = useState<ForgotPasswordResult | null>(null)
  const [status, setStatus] = useState<Status>('idle')

  const setEmailField = useCallback(
    (value: string) => {
      setEmail(value)
      setFieldError(null)
      setFormResult(null)
    },
    [],
  )

  const submit = useCallback(async () => {
    // Client-side validation
    const emailError = validateEmail(email)
    if (emailError) {
      setFieldError(emailError)
      return
    }

    setFieldError(null)
    setFormResult(null)
    setStatus('submitting')

    const request: ForgotPasswordRequest = { email }
    const result = await requestPasswordReset(request)

    if (result.ok) {
      setStatus('success')
      setFormResult(result)
      onSuccess?.()
      return
    }

    setStatus('error')
    setFormResult(result)
  }, [email, onSuccess])

  const reset = useCallback(() => {
    setEmail('')
    setFieldError(null)
    setFormResult(null)
    setStatus('idle')
  }, [])

  return {
    email,
    fieldError,
    formResult,
    status,
    isSubmitting: status === 'submitting',
    isSuccess: status === 'success',
    isError: status === 'error',
    setEmail: setEmailField,
    submit,
    reset,
  }
}
