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

// ---------------------------------------------------------------------------
// Remember-Me storage key
// Security note: Only the user's email address is persisted here — never a
// password, token, or any credential that could grant access. The sole
// purpose is to pre-fill the email field on the next visit as a UX
// convenience. Auth tokens are stored exclusively in HttpOnly cookies set
// by the Rust backend and are never accessible to JavaScript.
// ---------------------------------------------------------------------------
const REMEMBER_ME_KEY = 'genbi_remember_email'

/** Read the remembered email, validating it looks like an email address. */
function readRememberedEmail(): string {
  if (typeof window === 'undefined') return ''
  const raw = localStorage.getItem(REMEMBER_ME_KEY) ?? ''
  // Basic sanity check — reject anything that doesn't look like an email
  // so a tampered localStorage value can't pre-fill arbitrary strings.
  return raw.includes('@') && raw.length < 256 ? raw : ''
}

/**
 * Encapsulates all sign-in form state and side effects.
 * Components consume this hook and stay purely presentational.
 */
export function useLoginForm({ onSuccess }: UseLoginFormOptions = {}) {
  const [credentials, setCredentials] = useState<Credentials>(() => {
    const savedEmail = readRememberedEmail()
    return savedEmail ? { ...EMPTY_CREDENTIALS, email: savedEmail } : EMPTY_CREDENTIALS
  })
  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({})
  const [formError, setFormError] = useState<LoginFailure | null>(null)
  const [status, setStatus] = useState<Status>('idle')
  const [rememberMe, setRememberMe] = useState(() => {
    if (typeof window === 'undefined') return false
    return Boolean(readRememberedEmail())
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
        localStorage.setItem(REMEMBER_ME_KEY, credentials.email)
      } else {
        localStorage.removeItem(REMEMBER_ME_KEY)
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
