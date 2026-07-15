'use client'

import { ArrowLeft, Mail, CheckCircle2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useTranslations } from 'next-intl'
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

  const t = useTranslations('forgotPassword')

  return (
    <Card className={cn(styles.cardEnter, 'gap-0 p-6 shadow-xl sm:p-8')}>
      <CardHeader className="gap-1.5 px-0">
        <CardTitle className="text-xl font-semibold text-foreground">
          {t('title')}
        </CardTitle>
        <CardDescription>
          {t('description')}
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
              label={t('emailLabel')}
              type="email"
              placeholder={t('emailPlaceholder')}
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
              {isSubmitting ? t('sending') : t('sendButton')}
              {!isSubmitting ? <ArrowLeft className="size-4 rotate-180" /> : null}
            </Button>

            <div className="flex items-center justify-center pt-2">
              <button
                type="button"
                onClick={handleBackToLogin}
                disabled={isSubmitting}
                className="text-sm font-medium text-foreground transition-colors hover:text-primary disabled:opacity-50"
              >
                {t('backToLogin')}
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
                {t('checkEmailTitle')}
              </h3>
              <p className="text-sm text-muted-foreground">
                {formResult?.message || t('checkEmailDesc')}
              </p>
            </div>

            {/* Demo mode: Show reset link directly */}
            {formResult && 'resetLink' in formResult && formResult.resetLink ? (
              <div className="w-full rounded-md bg-muted p-3 text-left">
                <p className="mb-2 text-xs font-medium text-foreground">{t('demoMode')}</p>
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
              {t('backToLogin')}
            </Button>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
