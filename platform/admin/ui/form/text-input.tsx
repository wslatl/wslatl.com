'use client'

import { useEffect, useRef, useState } from 'react'
import { cn } from '../../../lib/cn'
import { controlBox, innerInput } from '../control'
import { CharacterCount } from './character-count'
import { useFieldControl, useFormApi } from './context'
import { partIds, useOwnId } from './field'

export type TextInputProps = Omit<React.ComponentProps<'input'>, 'type' | 'prefix' | 'width' | 'size'> & {
  type?: 'text' | 'email' | 'url' | 'search' | 'tel' | 'password'
  /** A number typed as text, with the keypad that suits it: inputmode and the form's check rather than type="number". */
  numeric?: 'integer' | 'decimal'
  /** Inside the box, before the text: "https://". */
  prefix?: string
  /** Inside the box, after the text: "seconds". Inside a Field, its unit is the suffix unless one is given. */
  suffix?: string
  /** Hosts, IDs, tokens: Geist Mono, spellcheck off, no automatic capitals. */
  mono?: boolean
  /** xs 6ch (a port), sm 12ch, md 32ch, auto as the browser sizes it, full (the default) the column's width. */
  width?: 'auto' | 'xs' | 'sm' | 'md' | 'full'
  /** "120 of 500 characters" under the box, with maxLength. */
  counter?: boolean
}

const widths = {
  auto: 'w-auto max-w-full',
  xs: 'w-[calc(6ch+2rem)] max-w-full',
  sm: 'w-[calc(12ch+2rem)] max-w-full',
  md: 'w-[calc(32ch+2rem)] max-w-full',
  full: 'w-full',
} as const

// The box and the input inside it, shared with the server's own controls
// (a table's toolbar) in ../control.ts, and still exported from here.
export { controlBox, innerInput } from '../control'

/**
 * A one-line text field (the admin UI spec, 4.13). In a Field it takes the
 * field's id, name, description, error and required state onto the input
 * itself, so a prefix, a suffix and a counter never hide what a screen
 * reader reads. A number is typed as text: inputmode brings the keypad and
 * the form checks it, with its range from min and max.
 *
 * Placeholders only ever show an example of the format, never the label.
 * autocomplete is off unless set, and new-password for a password, so a
 * browser never fills the admin's own password into an SMTP field.
 */
export function TextInput({
  type = 'text',
  numeric,
  prefix,
  suffix,
  mono = false,
  width = 'full',
  counter = false,
  maxLength,
  minLength,
  min,
  max,
  id,
  name,
  required,
  readOnly,
  disabled,
  autoComplete,
  spellCheck,
  defaultValue,
  value,
  onChange,
  className,
  'aria-describedby': describedByProp,
  'aria-invalid': invalidProp,
  ref,
  ...rest
}: TextInputProps) {
  const field = useFieldControl()
  const form = useFormApi()
  const input = useRef<HTMLInputElement | null>(null)
  const ownId = useOwnId(id)
  const controlId = field?.id ?? ownId
  const ids = partIds(controlId)
  const shownSuffix = suffix ?? field?.unit
  // The field already names its unit for screen readers; a suffix of the input's own is named here.
  const suffixId = shownSuffix && !field?.unit ? ids.unit : undefined
  const [length, setLength] = useState(() => [...String(value ?? defaultValue ?? '')].length)
  const counted = counter && typeof maxLength === 'number'
  // The form puts values back without a key being pressed (Discard): count again then.
  useEffect(() => {
    if (!counted || !form) return
    return form.onReset(() => setLength([...(input.current?.value ?? '')].length))
  }, [counted, form])
  const invalid = field?.invalid ?? (invalidProp === true || invalidProp === 'true')
  const locked = field?.readOnly || readOnly
  const describedBy = [describedByProp, field?.describedBy, suffixId, counted ? ids.count : undefined].filter(Boolean).join(' ') || undefined
  return (
    <div className={cn('flex min-w-0 flex-col', widths[width], className)}>
      <div className={controlBox({ invalid, readOnly: Boolean(locked), disabled })}>
        {prefix && (
          <span aria-hidden="true" className="shrink-0 pl-3 text-muted-foreground select-none">
            {prefix}
          </span>
        )}
        <input
          {...rest}
          ref={(node) => {
            input.current = node
            if (typeof ref === 'function') ref(node)
            else if (ref) ref.current = node
          }}
          id={controlId}
          name={field?.name ?? name}
          type={type}
          data-kind={numeric ? 'number' : 'text'}
          data-step-up={field?.stepUp ? '' : undefined}
          data-numeric={numeric}
          data-min={min}
          data-max={max}
          data-max-length={maxLength}
          data-min-length={minLength}
          inputMode={numeric === 'integer' ? 'numeric' : numeric === 'decimal' ? 'decimal' : rest.inputMode}
          required={field?.required ?? required}
          readOnly={locked}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          autoComplete={autoComplete ?? (type === 'password' ? 'new-password' : 'off')}
          spellCheck={spellCheck ?? (mono || type === 'email' || type === 'url' ? false : undefined)}
          autoCapitalize={mono || type === 'email' || type === 'url' ? 'off' : rest.autoCapitalize}
          autoCorrect={mono ? 'off' : rest.autoCorrect}
          translate={mono ? 'no' : rest.translate}
          defaultValue={defaultValue}
          value={value}
          onChange={(event) => {
            if (counted) setLength([...event.currentTarget.value].length)
            onChange?.(event)
          }}
          className={cn(innerInput, prefix && 'pl-1.5', shownSuffix && 'pr-1.5', mono && 'font-mono')}
        />
        {shownSuffix && (
          <span id={suffixId} aria-hidden={suffixId ? undefined : true} className="shrink-0 pr-3 text-muted-foreground select-none">
            {shownSuffix}
          </span>
        )}
      </div>
      {counted && <CharacterCount id={ids.count} length={length} max={maxLength} />}
    </div>
  )
}
