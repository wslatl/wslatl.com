'use client'

import { useEffect, useEffectEvent, useId, useRef, useState } from 'react'
import { cn } from '../../../lib/cn'
import { useAdminText } from '../../components/admin-text'
import { Icon } from '../icon'
import { type } from '../type'
import { useFormApi, useNotifyForm } from './context'
import { FieldErrorLine, FieldHelp, FieldNotes, fieldFrame, hasNotes, idFor, OptionalMark, partIds, useFieldError, useOwnId, type SettingNotes } from './field'
import { foldText } from './combo-match'
import type { Json } from './types'

export type CheckboxProps = Omit<React.ComponentProps<'input'>, 'type' | 'children'> & {
  label: string
  /** A line under the label, in Secondary. */
  description?: React.ReactNode
  /** Mixed: some of what it stands for are ticked, as "select all" shows. */
  indeterminate?: boolean
}

/** The 20px box: 4px corners, the one written exception to 8px, so it never reads as a radio button. The check and the bar are white on the Primary fill, in error too: the edge says it, not the mark. A table's row checkboxes are drawn in it too. */
export function Box({ input }: { input: React.ReactNode }) {
  return (
    <span className="relative mt-px flex size-5 shrink-0 items-center justify-center">
      {input}
      <Icon name="check" className="pointer-events-none absolute size-3.5 text-primary-foreground opacity-0 peer-checked:opacity-100 peer-indeterminate:opacity-0" />
      <span aria-hidden="true" className="pointer-events-none absolute h-0.5 w-2.5 rounded-full bg-primary-foreground opacity-0 peer-indeterminate:opacity-100" />
    </span>
  )
}

export const boxInput = (invalid: boolean) =>
  cn(
    'peer size-5 shrink-0 cursor-pointer appearance-none rounded-[4px] border bg-field transition-control disabled:cursor-not-allowed disabled:opacity-45',
    'checked:border-primary checked:bg-primary indeterminate:border-primary indeterminate:bg-primary',
    invalid ? 'border-danger' : 'border-input hover:border-muted-foreground',
  )

/**
 * One checkbox with its label (the admin UI spec, 4.17): a native box
 * with the Primary fill and a white check when ticked, and a bar when
 * mixed. Its label and description sit beside it, the description tied to
 * it. With a name it is a field of its own in a Form (true or false).
 */
export function Checkbox({ label, description, indeterminate = false, id, name, className, required, 'aria-describedby': describedByProp, ...rest }: CheckboxProps) {
  const controlId = useOwnId(id ?? (name ? idFor(name) : undefined))
  const ids = partIds(controlId)
  const shown = useFieldError(name ?? '', undefined)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    if (input.current) input.current.indeterminate = indeterminate
  }, [indeterminate])
  const describedBy = [describedByProp, description !== undefined ? ids.help : null, shown ? ids.error : null].filter(Boolean).join(' ') || undefined
  return (
    <div data-field={name} data-label={name ? label : undefined} data-control-id={name ? controlId : undefined} className={fieldFrame(Boolean(shown), className)}>
      <div className="flex items-start gap-3">
        <Box
          input={
            <input
              {...rest}
              ref={input}
              id={controlId}
              name={name}
              type="checkbox"
              data-kind={name ? 'boolean' : undefined}
              required={required}
              aria-invalid={shown ? true : undefined}
              aria-describedby={describedBy}
              className={boxInput(Boolean(shown))}
            />
          }
        />
        <div className="min-w-0 flex-1">
          <label htmlFor={controlId} className={cn(type.label, 'block cursor-pointer text-pretty text-foreground')}>
            {label}
          </label>
          {description !== undefined && (
            <p id={ids.help} className={cn(type.help, 'mt-0.5')}>
              {description}
            </p>
          )}
        </div>
      </div>
      {shown && <FieldErrorLine id={ids.error} message={shown} />}
    </div>
  )
}

export type CheckboxOption = { value: string; label: string; description?: string; disabled?: boolean }

export type CheckboxGroupProps = SettingNotes & {
  /** The name the form sends { values, default } under. */
  name: string
  legend: string
  help?: React.ReactNode
  error?: string
  /** It may be left with none ticked. Unless it says so, at least one must be. */
  optional?: boolean
  options: readonly CheckboxOption[]
  /** The ticked values. */
  value?: readonly string[]
  /** A "Default" radio at the end of each ticked row, all one group: the sender addresses an app may use, with its default. */
  withDefault?: { name?: string; label?: string; value?: string }
  /** A box over a long list that narrows it as the owner types. */
  filter?: { label: string }
  helpHref?: string
  id?: string
  className?: string
}

/** The value a group sends: the ticked values in the order of its options, and its default when it has one. */
const groupValue = (chosen: readonly string[], fallback: string | null, withDefault: boolean): Json =>
  withDefault ? { values: [...chosen], default: fallback } : { values: [...chosen] }

const readGroup = (value: Json | undefined): { values: string[]; default: string | null } | null => {
  if (value === null || typeof value !== 'object' || Array.isArray(value) || !Array.isArray(value.values)) return null
  return { values: value.values.filter((item): item is string => typeof item === 'string'), default: typeof value.default === 'string' ? value.default : null }
}

/**
 * Several choices from a short list (the admin UI spec, 4.17), up to about
 * fifteen: a fieldset and its legend, then each option with its
 * description. It sends { "values": [...] }, and with withDefault
 * { "values": [...], "default": "..." }: each ticked row has a Default
 * radio, unticking the default moves it to the first ticked row, and a
 * screen reader hears which one it is now. A Combobox with multiple sends
 * the same shape, so an app can swap one for the other as its list grows.
 */
export function CheckboxGroup({
  name,
  legend,
  help,
  error,
  optional = false,
  options,
  value = [],
  withDefault,
  filter,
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
}: CheckboxGroupProps) {
  const { t } = useAdminText()
  const form = useFormApi()
  const made = useId()
  const groupId = id ?? idFor(name)
  const ids = partIds(groupId)
  const order = options.map((option) => option.value)
  const inOrder = (values: Iterable<string>) => {
    const set = new Set(values)
    return order.filter((item) => set.has(item))
  }
  const [chosen, setChosen] = useState<string[]>(() => inOrder(value))
  const [fallback, setFallback] = useState<string | null>(() => (withDefault ? (withDefault.value ?? inOrder(value)[0] ?? null) : null))
  const [said, setSaid] = useState('')
  const [query, setQuery] = useState('')
  const shown = useFieldError(name, error)
  useNotifyForm([chosen, fallback])

  // Reads the options as the reset happens, which a page hands down once.
  const orderOf = useEffectEvent(inOrder)
  useEffect(() => {
    if (!form) return
    return form.onReset((values) => {
      const read = readGroup(values[name])
      if (!read) return
      setChosen(orderOf(read.values))
      setFallback(withDefault ? read.default : null)
      setSaid('')
    })
  }, [form, name, withDefault])

  function toggle(item: string, on: boolean) {
    const next = on ? inOrder([...chosen, item]) : chosen.filter((other) => other !== item)
    setChosen(next)
    if (!withDefault) return
    if (on && fallback === null) setFallback(item)
    if (!on && fallback === item) {
      const moved = next[0] ?? null
      setFallback(moved)
      const label = options.find((option) => option.value === moved)?.label
      setSaid(label ? t('ui.combo.defaultMoved', { label }) : '')
    }
  }

  const folded = foldText(query.trim())
  const visible = folded === '' ? options : options.filter((option) => foldText(option.label).includes(folded))
  const notes = { defaultNote, source, applies, appliesNote, locked }
  const describedBy = [help !== undefined || helpHref !== undefined || tighten !== undefined ? ids.help : null, shown ? ids.error : null, hasNotes(notes) ? ids.notes : null].filter(Boolean).join(' ') || undefined
  const radioName = withDefault?.name ?? `${name}.default`
  const firstId = `${made}-0`
  return (
    <fieldset
      data-field={name}
      data-label={legend}
      data-control-id={firstId}
      data-locked={locked ? '' : undefined}
      aria-describedby={describedBy}
      className={fieldFrame(Boolean(shown), cn('min-w-0', className))}
    >
      <legend className={cn(type.subheading, 'text-balance hyphens-auto text-foreground')}>
        {legend}
        {optional && <OptionalMark />}
      </legend>
      <FieldHelp id={ids.help} help={help} helpHref={helpHref} tighten={tighten} />
      {shown && <FieldErrorLine id={ids.error} message={shown} />}
      <input
        type="hidden"
        name={name}
        data-kind="json"
        data-managed=""
        data-required={optional ? undefined : ''}
        data-empty="chooseSome"
        data-step-up={stepUp ? '' : undefined}
        value={JSON.stringify(groupValue(chosen, fallback, Boolean(withDefault)))}
      />
      {filter && (
        <div className="mt-3">
          <label htmlFor={`${made}-filter`} className="sr-only">
            {filter.label}
          </label>
          <div className="relative flex min-h-10 items-center rounded-md border border-input bg-field has-[:focus-visible]:border-ring has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring pointer-coarse:min-h-11">
            <Icon name="search" className="ml-3 text-muted-foreground" />
            <input
              id={`${made}-filter`}
              type="search"
              value={query}
              placeholder={filter.label}
              autoComplete="off"
              onChange={(event) => setQuery(event.currentTarget.value)}
              className="min-h-[inherit] w-full min-w-0 bg-transparent px-2 py-2 text-base text-foreground outline-none placeholder:text-subtle-foreground sm:pointer-fine:text-sm"
            />
          </div>
        </div>
      )}
      <ul className="mt-3 flex flex-col gap-2">
        {options.map((option, index) => {
          const optionId = `${made}-${index}`
          const ticked = chosen.includes(option.value)
          const hidden = !visible.includes(option)
          return (
            <li key={option.value} hidden={hidden} className="flex min-w-0 items-start gap-3">
              <Box
                input={
                  <input
                    id={optionId}
                    type="checkbox"
                    value={option.value}
                    checked={ticked}
                    disabled={option.disabled}
                    // Locked: read and focused, never changed.
                    aria-disabled={locked ? true : undefined}
                    aria-describedby={option.description ? `${optionId}-description` : undefined}
                    onClick={locked ? (event) => event.preventDefault() : undefined}
                    onChange={(event) => toggle(option.value, event.currentTarget.checked)}
                    className={boxInput(Boolean(shown))}
                  />
                }
              />
              <div className="min-w-0 flex-1">
                <label htmlFor={optionId} className={cn(type.label, 'block cursor-pointer text-pretty break-words text-foreground', option.disabled && 'cursor-not-allowed text-disabled-foreground')}>
                  {option.label}
                </label>
                {option.description && (
                  <p id={`${optionId}-description`} className={cn(type.help, 'mt-0.5')}>
                    {option.description}
                  </p>
                )}
              </div>
              {withDefault && ticked && (
                <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-[13px]/[18px] text-muted-foreground pointer-coarse:min-h-11">
                  <input
                    type="radio"
                    name={radioName}
                    value={option.value}
                    checked={fallback === option.value}
                    aria-disabled={locked ? true : undefined}
                    onClick={locked ? (event) => event.preventDefault() : undefined}
                    onChange={() => setFallback(option.value)}
                    className="size-4 cursor-pointer accent-primary"
                  />
                  {withDefault.label ?? t('ui.combo.default')}
                  <span className="sr-only">, {option.label}</span>
                </label>
              )}
            </li>
          )
        })}
      </ul>
      <p aria-live="polite" className="sr-only">
        {said}
      </p>
      <FieldNotes id={ids.notes} {...notes} />
    </fieldset>
  )
}
