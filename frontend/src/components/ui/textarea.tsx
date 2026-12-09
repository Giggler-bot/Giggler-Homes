
import type { TextareaHTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string
  error?: string
}

export function Textarea({
  label,
  error,
  id,
  className,
  ...props
}: TextareaProps) {
  const textareaId = id ?? props.name

  return (
    <div className="w-full space-y-1.5">
      {label && (
        <label
          htmlFor={textareaId}
          className="block text-sm font-medium text-brand-primary"
        >
          {label}
        </label>
      )}

      <textarea
        id={textareaId}
        aria-invalid={Boolean(error)}
        aria-describedby={error && textareaId ? `${textareaId}-error` : undefined}
        className={cn(
          'min-h-28 w-full resize-y rounded-xl border bg-white px-4 py-3 text-sm text-brand-primary outline-none transition-colors placeholder:text-gray-400 focus:border-brand-primary focus:ring-2 focus:ring-brand-primary/10',
          error ? 'border-red-500' : 'border-gray-200',
          className,
        )}
        {...props}
      />

      {error && (
        <p id={textareaId ? `${textareaId}-error` : undefined} className="text-xs text-red-600">
          {error}
        </p>
      )}
    </div>
  )
}
