'use client'

import { ArrowRight, Lock, Mail } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { useLoginForm } from '@/hooks/use-login-form'
import { cn } from '@/lib/utils'
import { FormField } from './FormField'
import { GoogleIcon } from './google-icon'
import styles from './auth.module.css'

interface LoginCardProps {
  onSuccess?: () => void
}

export function LoginCard({ onSuccess }: LoginCardProps) {
  const {
    credentials,
    fieldErrors,
    formError,
    isSubmitting,
    rememberMe,
    setRememberMe,
    setField,
    submit,
  } = useLoginForm({ onSuccess })

  return (
    <Card className={cn(styles.cardEnter, 'gap-0 p-6 shadow-xl sm:p-8')}>
      <CardHeader className="gap-1.5 px-0">
        <CardTitle className="text-xl font-semibold text-foreground">
          Welcome back
        </CardTitle>
        <CardDescription>Access your data command center</CardDescription>
      </CardHeader>

      <CardContent className="px-0 pt-7">
        <form
          noValidate
          className={cn(styles.stagger, 'flex flex-col gap-5')}
          onSubmit={(event) => {
            event.preventDefault()
            void submit()
          }}
        >
          <FormField
            id="email"
            label="Email address"
            type="email"
            placeholder="name@company.com"
            autoComplete="email"
            value={credentials.email}
            error={fieldErrors.email}
            disabled={isSubmitting}
            icon={<Mail className="size-4" />}
            onChange={(value) => setField('email', value)}
          />

          <FormField
            id="password"
            label="Password"
            type="password"
            placeholder="••••••••"
            autoComplete="current-password"
            value={credentials.password}
            error={fieldErrors.password}
            disabled={isSubmitting}
            icon={<Lock className="size-4" />}
            onChange={(value) => setField('password', value)}
            action={
              <a
                href="/forgot-password"
                className="text-sm font-medium text-foreground transition-colors hover:text-primary"
              >
                Forgot password?
              </a>
            }
          />

          {/* Remember me toggle */}
          <div className="flex items-center gap-2">
            <input
              type="checkbox"
              id="remember"
              checked={rememberMe}
              onChange={(e) => setRememberMe(e.target.checked)}
              className="size-4 rounded border-border text-primary focus:ring-primary"
            />
            <label htmlFor="remember" className="text-xs text-muted-foreground select-none cursor-pointer">
              Remember me
            </label>
          </div>

          {formError ? (
            <p
              role="alert"
              className={cn(
                styles.errorEnter,
                'text-center text-xs font-bold uppercase tracking-wide text-destructive',
              )}
            >
              {formError.message}
            </p>
          ) : null}

          <Button
            type="submit"
            disabled={isSubmitting}
            className="h-11 w-full gap-2 text-sm font-semibold"
          >
            {isSubmitting ? 'Signing in…' : 'Sign In'}
            {!isSubmitting ? <ArrowRight className="size-4" /> : null}
          </Button>

          <div className="flex items-center gap-3 py-1">
            <span className="h-px flex-1 bg-border" />
            <span className="text-[10px] font-semibold uppercase tracking-widest text-muted-foreground">
              Or continue with
            </span>
            <span className="h-px flex-1 bg-border" />
          </div>

          <Button
            type="button"
            variant="outline"
            disabled={isSubmitting}
            className="h-11 w-full"
            aria-label="Continue with Google"
          >
            <GoogleIcon className="size-5" />
          </Button>
        </form>
      </CardContent>
    </Card>
  )
}
