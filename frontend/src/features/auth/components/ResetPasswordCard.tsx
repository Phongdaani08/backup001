'use client'

import { ArrowLeft, Lock, CheckCircle2, Check } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useResetPasswordForm } from '@/hooks/use-reset-password-form'
import { cn } from '@/lib/utils'
import { FormField } from './FormField'
import styles from './auth.module.css'

interface ResetPasswordCardProps {
  initialToken?: string
  onSuccess?: () => void
  onBackToLogin?: () => void
}

/**
 * Presentational component for reset password form.
 * Follows Separation of Concerns (Rule #1) - no inline styles, uses CSS Module.
 * Follows Separation of Logic (Rule #2) - logic is in useResetPasswordForm hook.
 * Follows Component Driven (Rule #4) - uses FormField atom component.
 * Follows Defend Against Crashes (Rule #6) - handles loading, error, and success states.
 */
export function ResetPasswordCard({ initialToken = '', onSuccess, onBackToLogin }: ResetPasswordCardProps) {
  const {
    token,
    newPassword,
    confirmPassword,
    fieldErrors,
    formResult,
    isSubmitting,
    isSuccess,
    isError,
    setToken,
    setNewPassword,
    setConfirmPassword,
    submit,
    reset,
  } = useResetPasswordForm({ onSuccess })

  // Initialize token from props if provided
  if (initialToken && !token) {
    setToken(initialToken)
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    void submit()
  }

  const handleBackToLogin = () => {
    reset()
    onBackToLogin?.()
  }

  return (
    <Card className={cn(styles.cardEnter, 'gap-0 p-6 shadow-xl sm:p-8')}>
      <CardHeader className="gap-1.5 px-0">
        <CardTitle className="text-xl font-semibold text-foreground">
          Set new password
        </CardTitle>
        <CardDescription>
          Enter your new password below to reset your account password
        </CardDescription>
      </CardHeader>

      <CardContent className="px-0 pt-7">
        {!isSuccess ? (
          <form
            noValidate
            className={cn(styles.stagger, 'flex flex-col gap-5')}
            onSubmit={handleSubmit}
          >
            {/* Hidden token field - populated from URL */}
            <input type="hidden" value={token} onChange={(e) => setToken(e.target.value)} />

            <FormField
              id="newPassword"
              label="New password"
              type="password"
              placeholder="••••••••"
              autoComplete="new-password"
              value={newPassword}
              error={fieldErrors.newPassword}
              disabled={isSubmitting}
              icon={<Lock className="size-4" />}
              onChange={setNewPassword}
            />

            <FormField
              id="confirmPassword"
              label="Confirm new password"
              type="password"
              placeholder="••••••••"
              autoComplete="new-password"
              value={confirmPassword}
              error={fieldErrors.confirmPassword}
              disabled={isSubmitting}
              icon={<Lock className="size-4" />}
              onChange={setConfirmPassword}
            />

            {/* Password requirements hint */}
            <div className="space-y-2 rounded-md bg-muted/50 p-3 text-xs">
              <p className="font-medium text-foreground">Password requirements:</p>
              <ul className="space-y-1 text-muted-foreground">
                <li className="flex items-center gap-2">
                  <Check className="size-3" />
                  At least 8 characters
                </li>
                <li className="flex items-center gap-2">
                  <Check className="size-3" />
                  At least one uppercase letter
                </li>
                <li className="flex items-center gap-2">
                  <Check className="size-3" />
                  At least one lowercase letter
                </li>
                <li className="flex items-center gap-2">
                  <Check className="size-3" />
                  At least one number
                </li>
                <li className="flex items-center gap-2">
                  <Check className="size-3" />
                  At least one special character
                </li>
              </ul>
            </div>

            {isError && formResult ? (
              <p
                role="alert"
                className={cn(
                  styles.errorEnter,
                  'text-center text-xs font-bold uppercase tracking-wide text-destructive',
                )}
              >
                {formResult.message}
              </p>
            ) : null}

            <Button
              type="submit"
              disabled={isSubmitting}
              className="h-11 w-full gap-2 text-sm font-semibold"
            >
              {isSubmitting ? 'Resetting…' : 'Reset password'}
              {!isSubmitting ? <ArrowLeft className="size-4 rotate-180" /> : null}
            </Button>

            <div className="flex items-center justify-center pt-2">
              <button
                type="button"
                onClick={handleBackToLogin}
                disabled={isSubmitting}
                className="text-sm font-medium text-foreground transition-colors hover:text-primary disabled:opacity-50"
              >
                Back to login
              </button>
            </div>
          </form>
        ) : (
          <div className={cn(styles.stagger, 'flex flex-col items-center gap-4 text-center')}>
            <div className="flex size-16 items-center justify-center rounded-full bg-green-100 dark:bg-green-900/20">
              <CheckCircle2 className="size-8 text-green-600 dark:text-green-400" />
            </div>

            <div className="flex flex-col gap-2">
              <h3 className="text-lg font-semibold text-foreground">
                Password reset successful
              </h3>
              <p className="text-sm text-muted-foreground">
                {formResult?.message || 'Your password has been reset successfully. You can now log in with your new password.'}
              </p>
            </div>

            <Button
              type="button"
              variant="outline"
              onClick={handleBackToLogin}
              className="h-11 w-full gap-2 text-sm font-semibold"
            >
              <ArrowLeft className="size-4" />
              Go to login
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
