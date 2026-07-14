'use client'

import { ArrowLeft, Mail, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useForgotPasswordForm } from '@/hooks/use-forgot-password-form'
import { cn } from '@/lib/utils'
import { FormField } from './FormField'
import styles from './auth.module.css'

interface ForgotPasswordCardProps {
  onSuccess?: () => void
  onBackToLogin?: () => void
}

/**
 * Presentational component for forgot password form.
 * Follows Separation of Concerns (Rule #1) - no inline styles, uses CSS Module.
 * Follows Separation of Logic (Rule #2) - logic is in useForgotPasswordForm hook.
 * Follows Component Driven (Rule #4) - uses FormField atom component.
 * Follows Defend Against Crashes (Rule #6) - handles loading, error, and success states.
 */
export function ForgotPasswordCard({ onSuccess, onBackToLogin }: ForgotPasswordCardProps) {
  const {
    email,
    fieldError,
    formResult,
    isSubmitting,
    isSuccess,
    isError,
    setEmail,
    submit,
    reset,
  } = useForgotPasswordForm({ onSuccess })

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
          Reset your password
        </CardTitle>
        <CardDescription>
          Enter your email address and we&apos;ll send you a link to reset your password
        </CardDescription>
      </CardHeader>

      <CardContent className="px-0 pt-7">
        {!isSuccess ? (
          <form
            noValidate
            className={cn(styles.stagger, 'flex flex-col gap-5')}
            onSubmit={handleSubmit}
          >
            <FormField
              id="email"
              label="Email address"
              type="email"
              placeholder="name@company.com"
              autoComplete="email"
              value={email}
              error={fieldError || undefined}
              disabled={isSubmitting}
              icon={<Mail className="size-4" />}
              onChange={setEmail}
            />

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
              {isSubmitting ? 'Sending…' : 'Send reset link'}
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
                Check your email
              </h3>
              <p className="text-sm text-muted-foreground">
                {formResult?.message || 'We have sent a password reset link to your email address (if it exists in our system).'}
              </p>
            </div>

            {/* Demo mode: Show reset link directly */}
            {formResult && 'resetLink' in formResult && formResult.resetLink ? (
              <div className="w-full rounded-md bg-muted p-3 text-left">
                <p className="mb-2 text-xs font-medium text-foreground">Demo Mode - Reset Link:</p>
                <a
                  href={formResult.resetLink}
                  className="break-all text-xs text-primary hover:underline"
                  target="_blank"
                  rel="noopener noreferrer"
                >
                  {formResult.resetLink}
                </a>
              </div>
            ) : null}

            <Button
              type="button"
              variant="outline"
              onClick={handleBackToLogin}
              className="h-11 w-full gap-2 text-sm font-semibold"
            >
              <ArrowLeft className="size-4" />
              Back to login
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
