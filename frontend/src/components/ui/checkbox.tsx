
import type { InputHTMLAttributes } from 'react'
import { cn } from '../../lib/utils'

interface CheckboxProps
  extends Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> {
  label: string
}

export function Checkbox({
  label,
  id,
  className,
  ...props
}: CheckboxProps) {
  const checkboxId = id ?? props.name

  return (
    <label
      htmlFor={checkboxId}
      className="inline-flex cursor-pointer items-center gap-2.5"
    >
      <input
        {...props}
        id={checkboxId}
        type="checkbox"
        className={cn(
          'size-4 cursor-pointer rounded border-gray-300 accent-brand-primary focus:ring-brand-primary/20',
          className,
        )}
      />

      <span className="text-sm text-gray-700">{label}</span>
    </label>
  )
}
