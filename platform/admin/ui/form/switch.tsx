'use client'

import { cn } from '../../../lib/cn'
import { type } from '../type'
import { FieldErrorLine, FieldNotes, fieldFrame, hasNotes, idFor, partIds, useFieldError, useOwnId, type SettingNotes } from './field'

export type SwitchProps = Omit<React.ComponentProps<'input'>, 'type' | 'role' | 'children'> &
  Omit<SettingNotes, 'tighten'> & {
    label: string
    /** One sentence under the label: what it turns on or off. */
    description?: React.ReactNode
    /** It cannot be turned now, and why: "Set up email first." With a link when there is a fix. */
    disabledReason?: React.ReactNode
    /**
     * Why it is in this state now, as a whole sentence from one of the app's
     * messages, with the time inside it: "Paused 2 hours ago by
     * owner@wslatl.com: moving the server." Never built from pieces, since
     * German and French put the time elsewhere in the sentence.
     */
    stateReason?: { text: React.ReactNode }
    /** row (the default, for settings): the label at the left, the switch at the right. inline: the switch before its label. */
    layout?: 'row' | 'inline'
    /** From the server render; the form's own check wins once it has looked. */
    error?: string
  }

/**
 * A switch (the admin UI spec, 4.16): a native checkbox with role="switch",
 * so it posts with its form, toggles with Space and reads as on or off
 * without script. Inside a Form it waits for Save like every field. The
 * label and the track both toggle it; its description, why it is in this
 * state and why it cannot be turned are tied to it for screen readers.
 *
 * Locked (disabledReason, or a locked setting): inactive but focusable,
 * so a keyboard still finds it and hears why; a press does nothing.
 */
export function Switch({
  label,
  description,
  disabledReason,
  stateReason,
  layout = 'row',
  error,
  defaultNote,
  source,
  applies,
  appliesNote,
  locked,
  stepUp = false,
  id,
  name,
  className,
  disabled,
  onClick,
  'aria-describedby': describedByProp,
  ...rest
}: SwitchProps) {
  const controlId = useOwnId(id ?? (name ? idFor(name) : undefined))
  const ids = partIds(controlId)
  const shown = useFieldError(name ?? '', error)
  const inactive = disabledReason !== undefined || locked !== undefined
  const notes = { defaultNote, source, applies, appliesNote, locked }
  const describedBy =
    [
      describedByProp,
      description !== undefined ? `${ids.help}` : null,
      stateReason ? `${ids.help}-state` : null,
      disabledReason !== undefined ? `${ids.help}-reason` : null,
      shown ? ids.error : null,
      hasNotes(notes) ? ids.notes : null,
    ]
      .filter(Boolean)
      .join(' ') || undefined
  const track = (
    <label htmlFor={controlId} className={cn('relative inline-flex shrink-0 cursor-pointer items-center justify-center pointer-coarse:min-h-11 pointer-coarse:min-w-11', inactive && 'cursor-not-allowed', disabled && 'cursor-not-allowed')}>
      <input
        {...rest}
        id={controlId}
        name={name}
        type="checkbox"
        // oxlint-disable-next-line jsx-a11y/role-has-required-aria-props -- a native checkbox with role="switch" carries its own checked state, which ARIA in HTML says not to repeat in aria-checked
        role="switch"
        data-kind="boolean"
        data-step-up={stepUp ? '' : undefined}
        disabled={disabled}
        aria-disabled={inactive || undefined}
        aria-invalid={shown ? true : undefined}
        aria-describedby={describedBy}
        onClick={(event) => {
          // Inactive with its reason on screen: the press changes nothing.
          if (inactive) event.preventDefault()
          else onClick?.(event)
        }}
        className="peer sr-only"
      />
      <span
        aria-hidden="true"
        data-switch-track=""
        className={cn(
          'block h-5 w-9 rounded-full border border-input bg-muted transition-control pointer-coarse:h-6 pointer-coarse:w-11',
          'peer-checked:border-primary peer-checked:bg-primary',
          'peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-ring',
          'peer-disabled:opacity-45 peer-aria-disabled:opacity-60',
          shown && 'border-danger',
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
  const words = (
    <div className="min-w-0 flex-1">
      <label htmlFor={controlId} className={cn(type.label, 'block cursor-pointer text-balance hyphens-auto text-foreground', inactive && 'cursor-default')}>
        {label}
      </label>
      {description !== undefined && (
        <p id={ids.help} className={cn(type.help, 'mt-0.5')}>
          {description}
        </p>
      )}
      {stateReason && (
        <p id={`${ids.help}-state`} className={cn(type.help, 'mt-0.5')}>
          {stateReason.text}
        </p>
      )}
      {disabledReason !== undefined && (
        <p id={`${ids.help}-reason`} className={cn(type.help, 'mt-0.5 text-muted-foreground')}>
          {disabledReason}
        </p>
      )}
      {shown && <FieldErrorLine id={ids.error} message={shown} />}
      <FieldNotes id={ids.notes} {...notes} />
    </div>
  )
  return (
    <div data-field={name} data-label={label} data-control-id={controlId} data-locked={locked ? '' : undefined} className={fieldFrame(Boolean(shown), className)}>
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
