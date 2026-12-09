'use client'

import { useId } from 'react'
import { cn } from '../lib/cn'

export type SwitchTrackProps = Omit<React.ComponentProps<'input'>, 'type' | 'role' | 'children'> & {
  /** The id the labels point at; the input carries it. */
  controlId: string
  /** Not turnable now, with the reason on screen: it stays focusable, a press changes nothing, and it is drawn dimmer. */
  inactive?: boolean
  /** Draws the track's edge in the danger colour. */
  invalid?: boolean
}

/**
 * The control alone: a native checkbox with role="switch", so it posts with
 * its form, toggles with Space and reads as on or off without script, in a
 * label that is the track. 44px to touch. The admin's form Switch draws this
 * one inside its Field, and the public Switch below draws it with its words.
 */
export function SwitchTrack({ controlId, inactive = false, invalid = false, disabled, onClick, className, ...rest }: SwitchTrackProps) {
  return (
    <label htmlFor={controlId} className={cn('relative inline-flex shrink-0 cursor-pointer items-center justify-center pointer-coarse:min-h-11 pointer-coarse:min-w-11', inactive && 'cursor-not-allowed', disabled && 'cursor-not-allowed')}>
      <input
        {...rest}
        id={controlId}
        type="checkbox"
        // oxlint-disable-next-line jsx-a11y/role-has-required-aria-props -- a native checkbox with role="switch" carries its own checked state, which ARIA in HTML says not to repeat in aria-checked
        role="switch"
        disabled={disabled}
        aria-disabled={inactive || undefined}
        aria-invalid={invalid ? true : undefined}
        onClick={(event) => {
          // Inactive with its reason on screen: the press changes nothing.
          if (inactive) event.preventDefault()
          else onClick?.(event)
        }}
        className={cn('peer sr-only', className)}
      />
      <span
        aria-hidden="true"
        data-switch-track=""
        className={cn(
          'block h-5 w-9 rounded-full border border-input bg-muted transition-control pointer-coarse:h-6 pointer-coarse:w-11',
          'peer-checked:border-primary peer-checked:bg-primary',
          'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring',
          'peer-disabled:opacity-45 peer-aria-disabled:opacity-60',
          invalid && 'border-danger',
        )}
      />
      <span
        aria-hidden="true"
        data-switch-thumb=""
        className={cn(
          'pointer-events-none absolute top-1/2 left-[calc(50%-15px)] size-3.5 -translate-y-1/2 rounded-full bg-muted-foreground transition-[translate,background-color] duration-150 pointer-coarse:left-[calc(50%-19px)] pointer-coarse:size-[18px]',
          'peer-checked:translate-x-4 peer-checked:bg-foreground pointer-coarse:peer-checked:translate-x-5',
          'peer-disabled:opacity-45 peer-aria-disabled:opacity-60',
        )}
      />
    </label>
  )
}

export type SwitchProps = Omit<React.ComponentProps<'input'>, 'type' | 'role' | 'children'> & {
  label: string
  /** One sentence under the label: what it turns on or off. */
  description?: React.ReactNode
  /** It cannot be turned now, and why: "Set up email first." The switch stays focusable and the reason is read with it. */
  disabledReason?: React.ReactNode
  /** row (the default): the label at the left, the switch at the right. inline: the switch before its label. */
  layout?: 'row' | 'inline'
  /** What is wrong with it, as a sentence. Marks the switch invalid and is read with it. */
  error?: string
  /** The word before the error for screen readers, such as "Error:" (`platform.notice.danger`). Left out, none. */
  errorPrefix?: string
}

/**
 * A switch with its words, for a public page (a setting, a preference): a
 * native checkbox with role="switch", so it works without script as a form
 * field and toggles with Space. The label and the track both toggle it; its
 * description, why it cannot be turned and its error are tied to it for
 * screen readers. Controlled with `checked` and `onChange`, or uncontrolled
 * with `defaultChecked`. The admin's own form Switch (inside a Field, with
 * where its value comes from) is built on the same SwitchTrack.
 */
export function Switch({ label, description, disabledReason, layout = 'row', error, errorPrefix, id, name, className, 'aria-describedby': describedByProp, ...rest }: SwitchProps) {
  const made = useId()
  const controlId = id ?? made
  const inactive = disabledReason !== undefined
  const describedBy =
    [describedByProp, description !== undefined ? `${controlId}-help` : null, inactive ? `${controlId}-reason` : null, error ? `${controlId}-error` : null].filter(Boolean).join(' ') || undefined
  const track = <SwitchTrack {...rest} name={name} controlId={controlId} inactive={inactive} invalid={Boolean(error)} aria-describedby={describedBy} />
  const words = (
    <div className="min-w-0 flex-1">
      <label htmlFor={controlId} className={cn('block cursor-pointer text-sm font-medium text-balance hyphens-auto text-foreground', inactive && 'cursor-default')}>
        {label}
      </label>
      {description !== undefined && (
        <p id={`${controlId}-help`} className="mt-0.5 max-w-[60ch] text-[13px]/[18px] text-pretty text-muted-foreground">
          {description}
        </p>
      )}
      {inactive && (
        <p id={`${controlId}-reason`} className="mt-0.5 max-w-[60ch] text-[13px]/[18px] text-pretty text-muted-foreground">
          {disabledReason}
        </p>
      )}
      {error && (
        <p id={`${controlId}-error`} className="mt-1 text-sm font-medium text-danger">
          {errorPrefix && <span className="sr-only">{errorPrefix} </span>}
          {error}
        </p>
      )}
    </div>
  )
  return (
    <div data-field={name} className={cn('flex min-w-0 flex-col', error && 'border-l-2 border-danger pl-3', className)}>
      <div className={cn('flex items-start', layout === 'row' ? 'justify-between gap-4' : 'gap-3')}>
        {layout === 'row' ? (
          <>
            {words}
            <span className="pt-0.5 pointer-coarse:-my-3 pointer-coarse:pt-0">{track}</span>
          </>
        ) : (
          <>
            <span className="pt-0.5 pointer-coarse:-my-3 pointer-coarse:pt-0">{track}</span>
            {words}
          </>
        )}
      </div>
    </div>
  )
}
