'use client'

import { cn } from '../../../lib/cn'
import { SwitchTrack } from '../../../components/switch'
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
 * A switch (the admin UI spec, 4.16): the kit's SwitchTrack, a native checkbox with role="switch",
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
    <SwitchTrack
      {...rest}
      controlId={controlId}
      name={name}
      data-kind="boolean"
      data-step-up={stepUp ? '' : undefined}
      disabled={disabled}
      inactive={inactive}
      invalid={Boolean(shown)}
      aria-describedby={describedBy}
      onClick={onClick}
    />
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
