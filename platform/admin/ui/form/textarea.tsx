'use client'

import { useEffect, useRef, useState } from 'react'
import { cn } from '../../../lib/cn'
import { CharacterCount } from './character-count'
import { useFieldControl, useFormApi } from './context'
import { partIds, useOwnId } from './field'

export type TextareaProps = Omit<React.ComponentProps<'textarea'>, 'rows'> & {
  /** How tall it starts, in lines: 2, 3, 4 (the default), 6, 8 or 10. */
  rows?: 2 | 3 | 4 | 6 | 8 | 10
  /** How tall it grows before it scrolls, in lines: 4, 6, 8, 12, 16 (the default) or 24. */
  maxRows?: 4 | 6 | 8 | 12 | 16 | 24
  mono?: boolean
  /** "120 of 500 characters" under it, with maxLength. */
  counter?: boolean
}

// Written out whole so Tailwind finds them: a line is the textarea's own line height (lh).
const minHeights = {
  2: 'min-h-[calc(2lh+1rem+2px)]',
  3: 'min-h-[calc(3lh+1rem+2px)]',
  4: 'min-h-[calc(4lh+1rem+2px)]',
  6: 'min-h-[calc(6lh+1rem+2px)]',
  8: 'min-h-[calc(8lh+1rem+2px)]',
  10: 'min-h-[calc(10lh+1rem+2px)]',
} as const
const maxHeights = {
  4: 'max-h-[calc(4lh+1rem+2px)]',
  6: 'max-h-[calc(6lh+1rem+2px)]',
  8: 'max-h-[calc(8lh+1rem+2px)]',
  12: 'max-h-[calc(12lh+1rem+2px)]',
  16: 'max-h-[calc(16lh+1rem+2px)]',
  24: 'max-h-[calc(24lh+1rem+2px)]',
} as const

/**
 * Text over several lines (the admin UI spec, 4.14), in the TextInput's
 * box. It grows with its text where the browser can (field-sizing), from
 * rows to maxRows, then scrolls; elsewhere it keeps to rows and can be
 * pulled taller. With counter and maxLength the count sits under it.
 */
export function Textarea({
  rows = 4,
  maxRows = 16,
  mono = false,
  counter = false,
  maxLength,
  minLength,
  id,
  name,
  required,
  readOnly,
  disabled,
  defaultValue,
  value,
  onChange,
  className,
  spellCheck,
  'aria-describedby': describedByProp,
  'aria-invalid': invalidProp,
  ref,
  ...rest
}: TextareaProps) {
  const field = useFieldControl()
  const form = useFormApi()
  const own = useRef<HTMLTextAreaElement | null>(null)
  const ownId = useOwnId(id)
  const controlId = field?.id ?? ownId
  const ids = partIds(controlId)
  const counted = counter && typeof maxLength === 'number'
  const [length, setLength] = useState(() => [...String(value ?? defaultValue ?? '')].length)
  useEffect(() => {
    if (!counted || !form) return
    return form.onReset(() => setLength([...(own.current?.value ?? '')].length))
  }, [counted, form])
  const invalid = field?.invalid ?? (invalidProp === true || invalidProp === 'true')
  const locked = field?.readOnly || readOnly
  const describedBy = [describedByProp, field?.describedBy, counted ? ids.count : undefined].filter(Boolean).join(' ') || undefined
  return (
    <div className={cn('flex min-w-0 flex-col', className)}>
      <textarea
        {...rest}
        ref={(node) => {
          own.current = node
          if (typeof ref === 'function') ref(node)
          else if (ref) ref.current = node
        }}
        id={controlId}
        name={field?.name ?? name}
        data-kind="text"
        data-step-up={field?.stepUp ? '' : undefined}
        data-max-length={maxLength}
        data-min-length={minLength}
        rows={rows}
        required={field?.required ?? required}
        readOnly={locked}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        spellCheck={spellCheck ?? (mono ? false : undefined)}
        defaultValue={defaultValue}
        value={value}
        onChange={(event) => {
          if (counted) setLength([...event.currentTarget.value].length)
          onChange?.(event)
        }}
        className={cn(
          'block w-full min-w-0 resize-y rounded-md border px-3 py-2 text-base text-foreground transition-control field-sizing-content placeholder:text-subtle-foreground sm:pointer-fine:text-sm',
          minHeights[rows] ?? minHeights[4],
          maxHeights[maxRows] ?? maxHeights[16],
          locked ? 'cursor-default border-border bg-transparent' : 'border-input bg-field',
          !locked && !disabled && !invalid && 'hover:border-muted-foreground',
          'focus-visible:border-ring',
          invalid && 'border-danger',
          disabled && 'cursor-not-allowed opacity-45',
          mono && 'font-mono',
        )}
      />
      {counted && <CharacterCount id={ids.count} length={length} max={maxLength} />}
    </div>
  )
}
