import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'
import styles from './auth.module.css'

interface AuthShellProps {
  children: ReactNode
}

/**
 * Full-viewport centered layout with the enterprise grid backdrop.
 * Purely presentational wrapper shared across auth screens.
 */
export function AuthShell({ children }: AuthShellProps) {
  return (
    <main
      className={cn(
        styles.backdrop,
        'flex min-h-svh w-full items-center justify-center bg-background px-4 py-10 sm:px-6',
      )}
    >
      <div className="w-full max-w-sm">{children}</div>
    </main>
  )
}
