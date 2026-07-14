import type { ReactNode } from 'react'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { cn } from '@/lib/utils'

interface FormFieldProps {
  id: string
  label: string
  type: string
  placeholder?: string
  value: string
  autoComplete?: string
  disabled?: boolean
  error?: string
  /** Trailing decorative icon rendered inside the input. */
  icon?: ReactNode
  /** Optional action rendered to the right of the label (e.g. "Forgot password?"). */
  action?: ReactNode
  onChange: (value: string) => void
}

/**
 * Labelled input with an optional trailing icon and inline validation message.
 * Stateless — all values and handlers are provided by the parent.
 */
export function FormField({
  id,
  label,
  type,
  placeholder,
  value,
  autoComplete,
  disabled,
  error,
  icon,
  action,
  onChange,
}: FormFieldProps) {
  const errorId = `${id}-error`

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <Label
          htmlFor={id}
          className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground"
        >
          {label}
        </Label>
        {action}
      </div>

      <div className="relative">
        <Input
          id={id}
          type={type}
          placeholder={placeholder}
          value={value}
          autoComplete={autoComplete}
          disabled={disabled}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? errorId : undefined}
          onChange={(event) => onChange(event.target.value)}
          className={cn(
            'h-11 rounded-lg border-transparent bg-field pr-10 text-sm text-foreground shadow-sm',
            'focus-visible:border-ring',
          )}
        />
        {icon ? (
          <span
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-3 flex items-center text-muted-foreground"
          >
            {icon}
          </span>
        ) : null}
      </div>

      {error ? (
        <p id={errorId} className="text-xs text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  )
}
