'use client'

import { useEffect, useEffectEvent, useState } from 'react'
import { cn } from '../../../lib/cn'
import { useAdminText } from '../../components/admin-text'
import { controlBox, innerInput } from '../control'
import { longTime, zoneLabel } from '../format'
import { useFieldControl, useFormApi, useNotifyForm } from './context'
import { isDay, isoOf, wallFromIso } from './date-time'
import { partIds, useOwnId } from './field'
import type { Json } from './types'

export type DateTimeFieldProps = {
  /** The name the form sends it under, when it is used outside a Field. */
  name?: string
  id?: string
  /**
   * Where it starts: an ISO moment ("2026-12-08T20:30:00.000Z") for a date
   * and time, "2026-12-08" for a date alone. Empty or left out, no time yet.
   */
  value?: string | null
  /** A date alone: no time of day and no zone, and "2026-12-08" is what it sends. */
  dateOnly?: boolean
  /** The earliest and latest it takes, in the same form as value. */
  min?: string
  max?: string
  required?: boolean
  disabled?: boolean
  readOnly?: boolean
  className?: string
  'aria-describedby'?: string
  'aria-invalid'?: boolean | 'true' | 'false'
}

/**
 * A date and time (or a date alone) the admin reads and types in its own
 * time zone (the admin UI spec, 4.13): the browser's own picker, the zone
 * written beside it ("CT"), and the moment it means written out under it in
 * the admin's language. What the form sends is a plain ISO value, never the
 * wall clock: "2026-12-08T20:30:00.000Z" for a moment, "2026-12-08" for a
 * day, or an empty text while nothing is chosen. Inside a Field it takes
 * the field's id, name, description, error and required state.
 */
export function DateTimeField({ name, id, value, dateOnly = false, min, max, required, disabled, readOnly, className, 'aria-describedby': describedByProp, 'aria-invalid': invalidProp }: DateTimeFieldProps) {
  const { t, locale } = useAdminText()
  const field = useFieldControl()
  const form = useFormApi()
  const ownId = useOwnId(id)
  const controlId = field?.id ?? ownId
  const ids = partIds(controlId)
  const toWall = (iso: string | null | undefined) => (dateOnly ? (iso && isDay(iso) ? iso : '') : wallFromIso(iso))
  const [wall, setWall] = useState(() => toWall(value))
  const iso = dateOnly ? wall : isoOf(wall)
  useNotifyForm(iso)
  // Read as the reset happens, so a changed dateOnly does not re-register the listener.
  const wallOf = useEffectEvent(toWall)
  useEffect(() => {
    if (!form || !(field?.name ?? name)) return
    const key = field?.name ?? name ?? ''
    return form.onReset((values: Readonly<Record<string, Json>>) => {
      const next = values[key]
      setWall(wallOf(typeof next === 'string' ? next : null))
    })
  }, [form, field?.name, name])

  const invalid = field?.invalid ?? (invalidProp === true || invalidProp === 'true')
  const locked = Boolean(field?.readOnly || readOnly)
  const isRequired = field?.required ?? required
  const showsZone = !dateOnly
  const preview = (() => {
    if (iso === '') return ''
    if (dateOnly) return new Intl.DateTimeFormat(locale, { dateStyle: 'full', timeZone: 'UTC' }).format(new Date(`${iso}T00:00:00Z`))
    return longTime(new Date(iso), locale)
  })()
  const describedBy = [describedByProp, field?.describedBy, showsZone ? ids.unit : undefined, preview ? ids.count : undefined].filter(Boolean).join(' ') || undefined
  const bound = (limit: string | undefined) => (limit === undefined ? undefined : toWall(limit) || undefined)
  return (
    <div className={cn('flex min-w-0 flex-col', className)}>
      <div className={cn(controlBox({ invalid, readOnly: locked, disabled }), 'w-full max-w-[22rem]')}>
        <input
          id={controlId}
          type={dateOnly ? 'date' : 'datetime-local'}
          lang={locale}
          value={wall}
          min={bound(min)}
          max={bound(max)}
          step={dateOnly ? undefined : 60}
          required={isRequired}
          readOnly={locked}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          onChange={(event) => setWall(event.currentTarget.value)}
          className={cn(innerInput, 'pl-3')}
        />
        {showsZone && (
          <span aria-hidden="true" className="shrink-0 pr-3 text-muted-foreground select-none">
            {zoneLabel}
          </span>
        )}
      </div>
      {/* What the form sends: the plain ISO value, kept by this control like a list's JSON. */}
      <input
        type="hidden"
        name={field?.name ?? name}
        value={iso}
        data-kind="text"
        data-managed=""
        data-required={isRequired ? '' : undefined}
        data-step-up={field?.stepUp ? '' : undefined}
        disabled={disabled}
      />
      {showsZone && (
        <span id={ids.unit} className="sr-only">
          {t('ui.field.dateTimeZone')}
        </span>
      )}
      <p id={ids.count} aria-live="polite" className={cn('mt-1 text-[13px]/[18px] text-muted-foreground empty:hidden')}>
        {preview}
      </p>
    </div>
  )
}
