'use client'

import { useEffect, useEffectEvent, useId, useRef, useState } from 'react'
import { cn } from '../../../lib/cn'
import { useAdminText } from '../../components/admin-text'
import { Button } from '../button'
import { IconButton } from '../icon-button'
import { type } from '../type'
import { useFormApi, useNotifyForm } from './context'
import { FieldErrorLine, FieldHelp, FieldNotes, fieldFrame, hasNotes, idFor, OptionalMark, partIds, useFieldError, type SettingNotes } from './field'
import { controlBox, innerInput } from './text-input'
import type { Json } from './types'

type Row = { id: number; key: string; value: string }

type EditorProps = SettingNotes & {
  name: string
  legend: string
  help?: React.ReactNode
  error?: string
  /** It may be left empty. */
  optional?: boolean
  /** "Add header": the button under the rows. */
  addLabel: string
  /** What an empty list says beside Add: "No headers yet." */
  emptyText?: string
  /** At most this many rows: Add stops there, and says so. */
  max?: number
  helpHref?: string
  id?: string
  className?: string
}

export type KeyValueEditorProps = EditorProps & {
  value: readonly { key: string; value: string }[]
  /** The column headings, shown once above the rows: "Name", "Value". */
  keyLabel: string
  valueLabel: string
  /** Values typed as passwords, each with Show. A blank value on a row that had one keeps the saved value. */
  secretValues?: boolean
  /** The rule every name keeps, as a pattern: "[A-Za-z0-9-]+". */
  keyPattern?: string
}

export type ListEditorProps = EditorProps & {
  value: readonly string[]
  /** The column heading, and each row's name: "Status codes". */
  itemLabel: string
  /** The rule every item keeps, as a pattern. */
  pattern?: string
}

/**
 * The rows themselves: one column for a list, two for names and values.
 * Each row's inputs have their own hidden label ("Name, row 2"), Remove is
 * named for its row ("Remove row 2, X-Token"), and a row added or removed
 * is said politely. After Add, focus goes to the new row; after Remove, to
 * the next row, or to Add when none is left.
 */
function RowsEditor({
  name,
  legend,
  help,
  error,
  optional = false,
  addLabel,
  emptyText,
  max,
  helpHref,
  id,
  className,
  defaultNote,
  source,
  applies,
  appliesNote,
  tighten,
  locked,
  stepUp = false,
  start,
  columns,
  secret = false,
  pattern,
  keyPattern,
  toValue,
  fromValue,
}: EditorProps & {
  start: Row[]
  columns: [string] | [string, string]
  secret?: boolean
  pattern?: string
  keyPattern?: string
  toValue: (rows: Row[]) => Json
  fromValue: (value: Json | undefined) => Row[] | null
}) {
  const { t } = useAdminText()
  const form = useFormApi()
  const made = useId()
  const fieldId = id ?? idFor(name)
  const ids = partIds(fieldId)
  const [rows, setRows] = useState<Row[]>(start)
  const [said, setSaid] = useState('')
  const [shown, setShown] = useState<Set<number>>(new Set())
  const nextId = useRef(start.length)
  const focusAfter = useRef<string | null>(null)
  const shownError = useFieldError(name, error)
  const two = columns.length === 2

  useNotifyForm(rows)

  const rowsFrom = useEffectEvent(fromValue)
  useEffect(() => {
    if (!form) return
    return form.onReset((values) => {
      const next = rowsFrom(values[name])
      if (!next) return
      nextId.current = next.length
      setRows(next)
      setSaid('')
    })
  }, [form, name])

  useEffect(() => {
    if (focusAfter.current === null) return
    document.getElementById(focusAfter.current)?.focus()
    focusAfter.current = null
    // Every render: the focus waits in a ref, and this takes it once the new row is in the page.
  })

  const full = max !== undefined && rows.length >= max
  // A name already in an earlier row: the error goes on the later one, naming the first.
  const firstRowOf = new Map<string, number>()
  const duplicateOf = new Map<number, number>()
  rows.forEach((row, index) => {
    const key = (two ? row.key : row.value).trim()
    if (key === '') return
    if (firstRowOf.has(key)) duplicateOf.set(row.id, (firstRowOf.get(key) ?? 0) + 1)
    else firstRowOf.set(key, index)
  })
  const firstDuplicate = rows.find((row) => duplicateOf.has(row.id))
  // A name or item that does not keep the rule its pattern sets.
  const rule = two ? keyPattern : pattern
  const breaks = (text: string) => {
    if (!rule || text.trim() === '') return false
    try {
      return !new RegExp(`^(?:${rule})$`, 'v').test(text.trim())
    } catch {
      return false
    }
  }
  const badIndex = rows.findIndex((row) => breaks(two ? row.key : row.value))
  const problem = firstDuplicate
    ? t('ui.rows.duplicate', { row: duplicateOf.get(firstDuplicate.id) ?? 1 })
    : badIndex >= 0
      ? t('ui.rows.pattern', { row: badIndex + 1 })
      : undefined

  function update(rowId: number, part: 'key' | 'value', text: string) {
    setRows((was) => was.map((row) => (row.id === rowId ? { ...row, [part]: text } : row)))
  }
  function add() {
    if (full || locked) return
    const rowId = nextId.current++
    focusAfter.current = `${made}-${rowId}-0`
    setRows((was) => [...was, { id: rowId, key: '', value: '' }])
    setSaid(t('ui.rows.added'))
  }
  function remove(index: number) {
    if (locked) return
    const next = rows[index + 1] ?? null
    focusAfter.current = next ? `${made}-${next.id}-0` : `${made}-add`
    setRows((was) => was.filter((_, at) => at !== index))
    setSaid(t('ui.rows.removed'))
  }

  const notes = { defaultNote, source, applies, appliesNote, locked }
  const describedBy = [help !== undefined || helpHref !== undefined || tighten !== undefined || secret ? ids.help : null, shownError ? ids.error : null, hasNotes(notes) ? ids.notes : null].filter(Boolean).join(' ') || undefined
  const gridCols = two ? 'grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto]' : 'grid-cols-[minmax(0,1fr)_auto]'
  return (
    <fieldset
      data-field={name}
      data-label={legend}
      data-control-id={rows[0] ? `${made}-${rows[0].id}-0` : `${made}-add`}
      data-locked={locked ? '' : undefined}
      aria-describedby={describedBy}
      className={fieldFrame(Boolean(shownError), cn('min-w-0', className))}
    >
      <legend className={cn(type.subheading, 'text-balance hyphens-auto text-foreground')}>
        {legend}
        {optional && <OptionalMark />}
      </legend>
      <FieldHelp id={ids.help} help={secret ? <>{help} {t('ui.rows.secretKeep')}</> : help} helpHref={helpHref} tighten={tighten} />
      {shownError && <FieldErrorLine id={ids.error} message={shownError} />}
      <input
        type="hidden"
        name={name}
        data-kind={two ? 'json' : 'list'}
        data-managed=""
        data-required={optional ? undefined : ''}
        data-empty="addOne"
        data-step-up={stepUp ? '' : undefined}
        data-problem={problem}
        value={JSON.stringify(toValue(rows))}
      />
      {rows.length > 0 && (
        <div className={cn('mt-3 grid items-start gap-x-2 gap-y-2', gridCols)}>
          {/* The column headings, once, above the first row; each input also has its own name. */}
          <span aria-hidden="true" className="text-xs font-medium text-muted-foreground">
            {columns[0]}
          </span>
          {two && (
            <span aria-hidden="true" className="text-xs font-medium text-muted-foreground">
              {columns[1]}
            </span>
          )}
          <span aria-hidden="true" />
          {rows.map((row, index) => {
            const number = index + 1
            const duplicate = duplicateOf.get(row.id)
            const keyText = two ? row.key : row.value
            const errorId = `${made}-${row.id}-dup`
            const broken = duplicate === undefined && breaks(keyText)
            return [
              <div key={`${row.id}-0`} className="min-w-0">
                <label htmlFor={`${made}-${row.id}-0`} className="sr-only">
                  {t('ui.rows.cell', { label: columns[0], row: number })}
                </label>
                <div className={controlBox({ invalid: duplicate !== undefined || broken, readOnly: Boolean(locked) })}>
                  <input
                    id={`${made}-${row.id}-0`}
                    value={two ? row.key : row.value}
                    readOnly={Boolean(locked)}
                    aria-invalid={duplicate !== undefined || broken || undefined}
                    aria-describedby={duplicate !== undefined || broken ? errorId : undefined}
                    autoComplete="off"
                    spellCheck={false}
                    onChange={(event) => update(row.id, two ? 'key' : 'value', event.currentTarget.value)}
                    className={cn(innerInput, 'font-mono')}
                  />
                </div>
                {duplicate !== undefined && <FieldErrorLine id={errorId} message={t('ui.rows.duplicate', { row: duplicate })} />}
                {broken && <FieldErrorLine id={errorId} message={t('ui.rows.patternHere')} />}
              </div>,
              two ? (
                <div key={`${row.id}-1`} className="min-w-0">
                  <label htmlFor={`${made}-${row.id}-1`} className="sr-only">
                    {t('ui.rows.cell', { label: columns[1] ?? '', row: number })}
                  </label>
                  <div className={controlBox({ readOnly: Boolean(locked) })}>
                    <input
                      id={`${made}-${row.id}-1`}
                      type={secret && !shown.has(row.id) ? 'password' : 'text'}
                      value={row.value}
                      readOnly={Boolean(locked)}
                      autoComplete={secret ? 'new-password' : 'off'}
                      spellCheck={false}
                      onChange={(event) => update(row.id, 'value', event.currentTarget.value)}
                      className={cn(innerInput, 'font-mono')}
                    />
                    {secret && (
                      <IconButton
                        icon={shown.has(row.id) ? 'eye-off' : 'eye'}
                        label={t('ui.rows.show', { row: number })}
                        pressed={shown.has(row.id)}
                        size="sm"
                        tooltip={false}
                        onClick={() =>
                          setShown((was) => {
                            const next = new Set(was)
                            if (next.has(row.id)) next.delete(row.id)
                            else next.add(row.id)
                            return next
                          })
                        }
                        className="mr-1 shrink-0"
                      />
                    )}
                  </div>
                </div>
              ) : null,
              // Locked, the rows are read and copied, never changed: no Remove, and the lock's reason says why once, under the list.
              locked ? (
                <span key={`${row.id}-remove`} aria-hidden="true" />
              ) : (
                <IconButton
                  key={`${row.id}-remove`}
                  icon="trash-2"
                  variant="ghost"
                  label={keyText.trim() ? t('ui.rows.removeNamed', { row: number, name: keyText.trim() }) : t('ui.rows.remove', { row: number })}
                  onClick={() => remove(index)}
                  tooltip={false}
                  className="mt-0 pointer-coarse:mt-0.5"
                />
              ),
            ]
          })}
        </div>
      )}
      {(!locked || rows.length === 0) && (
        <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-2">
          {!locked && (
            <Button id={`${made}-add`} size="sm" icon="plus" disabledReason={full ? t('ui.rows.max', { max: max ?? 0 }) : undefined} onClick={add}>
              {addLabel}
            </Button>
          )}
          {rows.length === 0 && <span className="text-sm text-muted-foreground">{emptyText ?? t('ui.rows.empty')}</span>}
        </div>
      )}
      <p aria-live="polite" className="sr-only">
        {said}
      </p>
      <FieldNotes id={ids.notes} {...notes} />
    </fieldset>
  )
}

/**
 * Rows of names and values (the admin UI spec, 4.22): a webhook's headers,
 * a monitor's request headers. The form sends [{ "key", "value" }], in
 * the rows' order. A name that is already in an earlier row is marked on
 * the later one ("This name is already in row 1.") and stops the save.
 */
export function KeyValueEditor({ value, keyLabel, valueLabel, secretValues = false, keyPattern, ...props }: KeyValueEditorProps) {
  return (
    <RowsEditor
      {...props}
      start={value.map((row, index) => ({ id: index, key: row.key, value: row.value }))}
      columns={[keyLabel, valueLabel]}
      secret={secretValues}
      keyPattern={keyPattern}
      // A row left blank on both sides is no row at all.
      toValue={(rows) => rows.filter((row) => row.key.trim() !== '' || row.value !== '').map((row) => ({ key: row.key.trim(), value: row.value }))}
      fromValue={(next) =>
        Array.isArray(next)
          ? next.flatMap((row, index) =>
              row !== null && typeof row === 'object' && !Array.isArray(row) && typeof row.key === 'string' && typeof row.value === 'string' ? [{ id: index, key: row.key, value: row.value }] : [],
            )
          : null
      }
    />
  )
}

/**
 * Rows of single values (the admin UI spec, 4.22): accepted status codes,
 * Checkly's locations. The form sends ["a", "b"], in the rows' order.
 */
export function ListEditor({ value, itemLabel, pattern, ...props }: ListEditorProps) {
  return (
    <RowsEditor
      {...props}
      start={value.map((item, index) => ({ id: index, key: '', value: item }))}
      columns={[itemLabel]}
      pattern={pattern}
      toValue={(rows) => rows.map((row) => row.value.trim()).filter((item) => item !== '')}
      fromValue={(next) => (Array.isArray(next) ? next.flatMap((item, index) => (typeof item === 'string' ? [{ id: index, key: '', value: item }] : [])) : null)}
    />
  )
}
