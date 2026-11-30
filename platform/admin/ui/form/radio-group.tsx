'use client'

import { useId } from 'react'
import { cn } from '../../../lib/cn'
import { type } from '../type'
import { FieldErrorLine, FieldHelp, FieldNotes, fieldFrame, hasNotes, idFor, OptionalMark, partIds, useFieldError, type SettingNotes } from './field'

export type RadioOption = {
  value: string
  label: string
  description?: string
  disabled?: boolean
  /** Why it cannot be chosen, after its label: it stays in its place, so the owner sees every choice there is. */
  disabledReason?: string
}

export type RadioGroupProps = SettingNotes & {
  name: string
  legend: string
  help?: React.ReactNode
  error?: string
  options: readonly RadioOption[]
  /** The chosen value. */
  value?: string
  /** list: a column of options. cards: each a bordered box, the chosen one edged in blue, for a choice that shapes the rest (a monitor's type). */
  variant?: 'list' | 'cards'
  /** cards side by side, from a 560px section. */
  columns?: 1 | 2 | 3
  /** One must be chosen, unless this is false. */
  required?: boolean
  helpHref?: string
  id?: string
  className?: string
}

const gridColumns = { 1: '', 2: '@min-[35rem]/section:grid-cols-2', 3: '@min-[35rem]/section:grid-cols-2 @min-[45rem]/section:grid-cols-3' } as const

/**
 * One choice from a few (the admin UI spec, 4.18): native radio buttons in
 * a fieldset, so the arrow keys move and choose and Tab enters on the
 * chosen one. A choice that cannot be made stays where it is, greyed, with
 * its reason after its label, never hidden. The form sends the chosen
 * value, or null.
 */
export function RadioGroup({
  name,
  legend,
  help,
  error,
  options,
  value,
  variant = 'list',
  columns = 1,
  required,
  helpHref,
  defaultNote,
  source,
  applies,
  appliesNote,
  tighten,
  locked,
  stepUp = false,
  id,
  className,
}: RadioGroupProps) {
  const made = useId()
  const groupId = id ?? idFor(name)
  const ids = partIds(groupId)
  const shown = useFieldError(name, error)
  const notes = { defaultNote, source, applies, appliesNote, locked }
  const describedBy = [help !== undefined || helpHref !== undefined || tighten !== undefined ? ids.help : null, shown ? ids.error : null, hasNotes(notes) ? ids.notes : null].filter(Boolean).join(' ') || undefined
  const chosenIndex = Math.max(
    0,
    options.findIndex((option) => option.value === value),
  )
  const cards = variant === 'cards'
  return (
    <fieldset
      data-field={name}
      data-label={legend}
      data-control-id={`${made}-${chosenIndex}`}
      data-locked={locked ? '' : undefined}
      aria-describedby={describedBy}
      className={fieldFrame(Boolean(shown), cn('min-w-0', className))}
    >
      <legend className={cn(type.subheading, 'text-balance hyphens-auto text-foreground')}>
        {legend}
        {required === false && <OptionalMark />}
      </legend>
      <FieldHelp id={ids.help} help={help} helpHref={helpHref} tighten={tighten} />
      {shown && <FieldErrorLine id={ids.error} message={shown} />}
      <div className={cn('mt-3', cards ? cn('grid grid-cols-1 gap-3', gridColumns[columns]) : 'flex flex-col gap-2')}>
        {options.map((option, index) => {
          const optionId = `${made}-${index}`
          const off = option.disabled || option.disabledReason !== undefined
          const describedOption = [option.description ? `${optionId}-description` : null, option.disabledReason ? `${optionId}-reason` : null].filter(Boolean).join(' ') || undefined
          return (
            <div
              key={option.value}
              className={cn(
                'relative flex min-w-0 items-start gap-3',
                cards && 'rounded-md border border-input bg-field p-3 transition-control has-[:checked]:border-link has-[:checked]:bg-row-selected has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring',
                cards && !off && 'hover:border-muted-foreground',
                cards && off && 'opacity-60',
              )}
            >
              <input
                id={optionId}
                type="radio"
                name={name}
                value={option.value}
                data-kind="choice"
                data-step-up={stepUp ? '' : undefined}
                defaultChecked={value === option.value}
                disabled={off}
                required={required ?? true}
                aria-describedby={describedOption}
                // Locked: read and focused, never changed.
                aria-disabled={locked ? true : undefined}
                onClick={locked ? (event) => event.preventDefault() : undefined}
                className={cn(
                  'mt-0.5 size-4 shrink-0 cursor-pointer accent-primary disabled:cursor-not-allowed pointer-coarse:size-5',
                  cards && 'focus-visible:outline-none',
                )}
              />
              <div className="min-w-0 flex-1">
                <label
                  htmlFor={optionId}
                  className={cn(type.label, 'block cursor-pointer text-pretty break-words text-foreground', cards && 'after:absolute after:inset-0', off && 'cursor-not-allowed text-disabled-foreground')}
                >
                  {option.label}
                </label>
                {option.description && (
                  <p id={`${optionId}-description`} className={cn(type.help, 'mt-0.5')}>
                    {option.description}
                  </p>
                )}
                {option.disabledReason && (
                  <p id={`${optionId}-reason`} className={cn(type.help, 'mt-0.5 text-muted-foreground')}>
                    {option.disabledReason}
                  </p>
                )}
              </div>
            </div>
          )
        })}
      </div>
      <FieldNotes id={ids.notes} {...notes} />
    </fieldset>
  )
}
