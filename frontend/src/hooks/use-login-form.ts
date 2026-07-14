'use client'

import { useCallback, useState } from 'react'
import { signIn } from '@/lib/auth/auth-service'
import { validateCredentials, hasErrors } from '@/lib/auth/validation'
import type { Credentials, FieldErrors, LoginFailure } from '@/lib/auth/types'

type Status = 'idle' | 'submitting' | 'success'

interface UseLoginFormOptions {
  onSuccess?: () => void
}

const EMPTY_CREDENTIALS: Credentials = { email: '', password: '' }

/**
 * Encapsulates all sign-in form state and side effects.
 * Components consume this hook and stay purely presentational.
 */
export function useLoginForm({ onSuccess }: UseLoginFormOptions = {}) {
  const [credentials, setCredentials] = useState<Credentials>(() => {
    if (typeof window === 'undefined') return EMPTY_CREDENTIALS

    const savedEmail = localStorage.getItem('genbi_email')
    return savedEmail ? { ...EMPTY_CREDENTIALS, email: savedEmail } : EMPTY_CREDENTIALS
  })
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<LoginFailure | null>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [rememberMe, setRememberMe] = useState(() => {
    if (typeof window === 'undefined') return false
    return Boolean(localStorage.getItem('genbi_email'))
  })

  const setField = useCallback(
    (field: keyof Credentials, value: string) => {
      setCredentials((prev) => ({ ...prev, [field]: value }))
      setFieldErrors((prev) => {
        if (!prev[field]) return prev
        const next = { ...prev }
        delete next[field]
        return next
      })
      setFormError(null)
    },
    [],
  )

  const submit = useCallback(async () => {
    const nextFieldErrors = validateCredentials(credentials)
    if (hasErrors(nextFieldErrors)) {
      setFieldErrors(nextFieldErrors)
      return
    }

    setFieldErrors({})
    setFormError(null)
    setStatus('submitting')

    const result = await signIn(credentials)

    if (result.ok) {
      if (rememberMe) {
        localStorage.setItem('genbi_email', credentials.email)
      } else {
        localStorage.removeItem('genbi_email')
      }
      setStatus('success')
      onSuccess?.()
      return
    }

    setFormError(result)
    setStatus('idle')
  }, [credentials, rememberMe, onSuccess])

  return {
    credentials,
    fieldErrors,
    formError,
    status,
    isSubmitting: status === 'submitting',
    rememberMe,
    setRememberMe,
    setField,
    submit,
  }
}
