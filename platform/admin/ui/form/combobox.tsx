'use client'

import { Fragment, useCallback, useEffect, useId, useEffectEvent, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { cn } from '../../../lib/cn'
import { useAdminText } from '../../components/admin-text'
import { Icon } from '../icon'
import { IconButton } from '../icon-button'
import { exactOption, filterOptions, matchRanges, type ComboGroup } from './combo-match'
import { useFieldControl, useFormApi, useNotifyForm } from './context'
import { useOwnId } from './field'
import { getJson, isAdminRoute } from './post'
import { controlBox, innerInput } from './text-input'
import type { AdminRoute, ComboOption, Json } from './types'

export type ComboboxProps = {
  /** Inside a Field, the field's name. */
  name?: string
  /** Every option, up to about 2,000, sent with the page. */
  options?: readonly ComboOption[]
  /** Or looked up on the server as the owner types: a GET of ?q= that answers ComboOption[]. */
  searchRoute?: AdminRoute
  /** The order groups show in, and their headings. Left out, the options' own group names, in the order they first appear. */
  groups?: readonly ComboGroup[]
  /** The chosen value, or values with multiple. */
  value?: string | readonly string[]
  /**
   * Outside a Form, each change the owner makes to the chosen: every value
   * chosen now, so one at most without multiple, none once cleared. Text
   * that is not an option changes nothing, and the field says so. With it
   * the field also follows `value` when the page changes it; without it,
   * `value` is only where the field starts.
   */
  onValueChange?: (chosen: readonly string[]) => void
  /** Choose many: a checkbox on each option, the list stays open, the chosen show under the field. */
  multiple?: boolean
  /** With multiple: one chosen row is the default, with a radio of its own. */
  withDefault?: { name?: string; label?: string; value?: string }
  /** An example, never the label: "Minecraft". */
  placeholder?: string
  /** With multiple: at most this many. */
  max?: number
  /** What the list says when nothing matches: "No game or category matches." */
  emptyText?: string
  id?: string
  required?: boolean
  disabled?: boolean
  'aria-describedby'?: string
  className?: string
}

type Remote = { state: 'idle' | 'searching' | 'failed' | 'done'; options: ComboOption[] }

const subscribeNothing = () => () => {}

/** The map with any option it has not seen yet added; the first label seen for a value stays. */
const mergeKnown = (map: Map<string, ComboOption>, options: readonly ComboOption[]) => {
  const next = new Map(map)
  for (const option of options) if (!next.has(option.value)) next.set(option.value, option)
  return next
}

const asOption = (value: unknown): ComboOption | null => {
  if (value === null || typeof value !== 'object') return null
  const item = value as Record<string, unknown>
  if (typeof item.value !== 'string' || typeof item.label !== 'string') return null
  return {
    value: item.value,
    label: item.label,
    group: typeof item.group === 'string' ? item.group : undefined,
    description: typeof item.description === 'string' ? item.description : undefined,
    keywords: Array.isArray(item.keywords) ? item.keywords.filter((word): word is string => typeof word === 'string') : undefined,
    lang: typeof item.lang === 'string' ? item.lang : undefined,
    disabled: item.disabled === true,
    disabledReason: typeof item.disabledReason === 'string' ? item.disabledReason : undefined,
  }
}

/** A label with the typed words marked: the link blue at 24% and an underline, so the match is never colour alone. */
function Marked({ label, query }: { label: string; query: string }) {
  const ranges = matchRanges(label, query)
  if (ranges.length === 0) return <>{label}</>
  const parts: React.ReactNode[] = []
  let at = 0
  for (const [start, end] of ranges) {
    if (start > at) parts.push(label.slice(at, start))
    parts.push(
      <mark key={start} className="bg-link/24 text-foreground underline decoration-link underline-offset-2">
        {label.slice(start, end)}
      </mark>,
    )
    at = end
  }
  if (at < label.length) parts.push(label.slice(at))
  return <>{parts}</>
}

const sheetQuery = '(pointer: coarse) and (max-width: 639.98px)'

/** One option of the server's own select, drawn before the island starts. */
const optionTag = (option: ComboOption) => (
  <option key={option.value} value={option.value} disabled={option.disabled || option.disabledReason !== undefined} lang={option.lang}>
    {option.label}
  </option>
)

/**
 * A searchable choice from a long list, one or many (the admin UI spec,
 * 4.42): the knowledge base's 311 categories in their groups, its 554
 * guides, a hundred monitors, the senders with a default. Every word typed
 * must start a word of an option's label or keywords, without regard to
 * case or accents; those whose label starts with the text come first. At
 * most 100 show at once, so 2,000 options never put 2,000 rows in the page.
 *
 * Without script, or before it starts, the server's native select holds
 * the same options and the chosen ones, so the page works and shows the
 * right value from its first paint. With script, the input is an ARIA
 * combobox: Down opens, Up and Down move while focus stays in the input,
 * Enter chooses, Escape closes and a second Escape clears what was typed,
 * Tab leaves without choosing. One value: text left in the field that is
 * not an option's label stays as typed, and the form says "Choose one from
 * the list.", so nothing changes behind the owner's back. Many: the
 * chosen show as chips under the field (or rows with a Default radio),
 * Backspace in the empty input takes the last one off, and the form sends
 * { values, default } as a CheckboxGroup does.
 *
 * On a phone with a touch screen the list opens as a sheet over the whole
 * screen, its search field at the top, so the keyboard never covers it.
 */
export function Combobox({
  name: nameProp,
  options: given,
  searchRoute,
  groups: groupsProp,
  value,
  onValueChange,
  multiple = false,
  withDefault,
  placeholder,
  max,
  emptyText,
  id,
  required: requiredProp,
  disabled = false,
  'aria-describedby': describedByProp,
  className,
}: ComboboxProps) {
  const { t } = useAdminText()
  const field = useFieldControl()
  const form = useFormApi()
  const ownId = useOwnId(id)
  const controlId = field?.id ?? ownId
  const name = field?.name ?? nameProp
  const label = field?.label ?? ''
  const required = field?.required ?? requiredProp ?? false
  const readOnly = Boolean(field?.readOnly)
  const made = useId()
  const listId = `${made}-list`
  const options = useMemo(() => given ?? [], [given])
  const groups = useMemo<ComboGroup[]>(() => {
    if (groupsProp && groupsProp.length > 0) return [...groupsProp]
    const seen: ComboGroup[] = []
    for (const option of options) if (option.group && !seen.some((group) => group.id === option.group)) seen.push({ id: option.group, label: option.group })
    return seen
  }, [groupsProp, options])

  const startValues = (): string[] => (Array.isArray(value) ? [...value] : typeof value === 'string' && value !== '' ? [value] : [])
  // False on the server and for the first hydration render, true after: the island takes over from the plain select.
  const mounted = useSyncExternalStore(subscribeNothing, () => true, () => false)
  const [open, setOpen] = useState(false)
  const [sheet, setSheet] = useState(false)
  const [chosen, setChosen] = useState<string[]>(startValues)
  const [fallback, setFallback] = useState<string | null>(() => (multiple && withDefault ? (withDefault.value ?? startValues()[0] ?? null) : null))
  // Every option ever seen, so a value picked from a remote search keeps its label after the list changes.
  // Adjusted during render when the options change, which is how React derives state from a changing prop.
  const [known, setKnown] = useState(() => ({ from: options, map: mergeKnown(new Map<string, ComboOption>(), options) }))
  // The updater form, so a search result remembered in the same pass is merged in rather than replaced.
  if (known.from !== options) setKnown((prev) => ({ from: options, map: mergeKnown(prev.map, options) }))
  const remember = useCallback(
    (found: ComboOption[]) =>
      setKnown((prev) => {
        const map = new Map(prev.map)
        for (const option of found) map.set(option.value, option)
        return { from: prev.from, map }
      }),
    [],
  )
  const labelOf = (item: string) => known.map.get(item)?.label ?? item
  const [query, setQuery] = useState(() => (!multiple && startValues()[0] ? (options.find((option) => option.value === startValues()[0])?.label ?? startValues()[0]) : ''))
  const [opened, setOpened] = useState('')
  const [activeValue, setActiveValue] = useState<string | null>(null)
  const [problem, setProblem] = useState<string | null>(null)
  const [remote, setRemote] = useState<Remote>({ state: 'idle', options: [] })
  // With onValueChange the page holds the value too: one it changes itself shows here, adjusted during render as above.
  const start = JSON.stringify(startValues())
  const [followed, setFollowed] = useState(start)
  if (followed !== start) {
    setFollowed(start)
    if (onValueChange && start !== JSON.stringify(chosen)) {
      const next = startValues()
      setChosen(next)
      if (withDefault) setFallback(fallback !== null && next.includes(fallback) ? fallback : (next[0] ?? null))
      if (!multiple) setQuery(next[0] ? (options.find((option) => option.value === next[0])?.label ?? labelOf(next[0])) : '')
      setProblem(null)
    }
  }
  const [spoken, setSpoken] = useState('')
  const [said, setSaid] = useState('')
  const [retry, setRetry] = useState(0)
  const input = useRef<HTMLInputElement>(null)
  const sheetInput = useRef<HTMLInputElement>(null)
  const box = useRef<HTMLDivElement>(null)
  const pop = useRef<HTMLDivElement>(null)

  // Tell the form each change of the chosen, after it is in the page.
  useNotifyForm([chosen, fallback, problem])

  // Reads the labels this island already holds as the reset happens.
  const labelNow = useEffectEvent(labelOf)
  useEffect(() => {
    if (!form || !name) return
    return form.onReset((values) => {
      const next = values[name]
      if (multiple) {
        const read = next !== null && typeof next === 'object' && !Array.isArray(next) && Array.isArray(next.values) ? next : null
        if (!read) return
        const items = (read.values as Json[]).filter((item): item is string => typeof item === 'string')
        setChosen(items)
        setFallback(withDefault ? (typeof read.default === 'string' ? read.default : (items[0] ?? null)) : null)
      } else {
        const item = typeof next === 'string' && next !== '' ? next : null
        setChosen(item ? [item] : [])
        setQuery(item ? labelNow(item) : '')
      }
      setProblem(null)
    })
  }, [form, name, multiple, withDefault])

  // Searching on the server: a pause of 200ms in typing asks, and the latest answer wins.
  const searching = searchRoute !== undefined && isAdminRoute(searchRoute)
  // The attempt count is part of the request, so pressing retry asks again.
  const request = useMemo(() => ({ route: searchRoute, text: query.trim(), attempt: retry }), [searchRoute, query, retry])
  useEffect(() => {
    const { route, text } = request
    if (!searching || !open || route === undefined) return
    const controller = new AbortController()
    const timer = setTimeout(async () => {
      setRemote((was) => ({ state: 'searching', options: was.options }))
      try {
        const joiner = route.includes('?') ? '&' : '?'
        const { status, data } = await getJson(`${route}${joiner}q=${encodeURIComponent(text)}`, { signal: controller.signal })
        const items = Array.isArray(data.items) ? data.items : Array.isArray(data.options) ? data.options : null
        if (status < 200 || status >= 300 || items === null) {
          setRemote({ state: 'failed', options: [] })
          return
        }
        const found = items.map(asOption).filter((option): option is ComboOption => option !== null)
        remember(found)
        setRemote({ state: 'done', options: found })
      } catch (error) {
        if (!(error instanceof DOMException && error.name === 'AbortError')) setRemote({ state: 'failed', options: [] })
      }
    }, 200)
    return () => {
      clearTimeout(timer)
      controller.abort()
    }
  }, [searching, open, request, remember])

  // A single value's own label in the field lists everything, so the list can be browsed from it.
  const filterText = !multiple && chosen[0] && query === labelOf(chosen[0]) ? '' : query
  const list = useMemo(
    () => (searching ? filterOptions(remote.options, '', groups) : filterOptions(options, filterText, groups)),
    [searching, remote.options, options, filterText, groups],
  )
  const flat = useMemo(() => list.groups.flatMap((group) => group.options), [list])
  const atMax = multiple && max !== undefined && chosen.length >= max
  const isOff = (option: ComboOption) => option.disabled === true || option.disabledReason !== undefined || (atMax && !chosen.includes(option.value))
  // The active option: the one moved to, or else the first that can be chosen, so Enter takes the best match of what was typed.
  const movedTo = flat.findIndex((option) => option.value === activeValue)
  const activeIndex = !open ? -1 : movedTo >= 0 ? movedTo : flat.findIndex((option) => !isOff(option))
  const optionId = (index: number) => `${listId}-${index}`

  // Spoken once the typing stops for 500ms: how many match, or that it is searching.
  useEffect(() => {
    if (!open) return
    const timer = setTimeout(() => {
      setSpoken(searching && remote.state === 'searching' ? t('ui.combo.searching') : t('ui.combo.results', { count: list.total }))
    }, 500)
    return () => clearTimeout(timer)
  }, [open, list.total, searching, remote.state, t])

  // Where the list goes: under the field, or above it when there is no room below.
  const place = useCallback(() => {
    const panel = pop.current
    const anchor = box.current
    if (!panel || !anchor || sheet || typeof panel.showPopover !== 'function') return
    const rect = anchor.getBoundingClientRect()
    const below = window.innerHeight - rect.bottom
    const above = rect.top
    const flip = below < 240 && above > below
    const width = Math.max(rect.width, 280)
    const left = Math.min(Math.max(8, rect.left), Math.max(8, window.innerWidth - width - 8))
    panel.style.setProperty('position', 'fixed')
    panel.style.setProperty('inset', 'auto')
    panel.style.setProperty('margin', '0')
    panel.style.setProperty('left', `${left}px`)
    panel.style.setProperty('width', `${width}px`)
    panel.style.setProperty('max-height', `${Math.max(160, Math.min(320, (flip ? above : below) - 12))}px`)
    if (flip) {
      panel.style.setProperty('top', 'auto')
      panel.style.setProperty('bottom', `${window.innerHeight - rect.top + 4}px`)
    } else {
      panel.style.setProperty('bottom', 'auto')
      panel.style.setProperty('top', `${rect.bottom + 4}px`)
    }
  }, [sheet])

  useLayoutEffect(() => {
    const panel = pop.current
    if (!panel) return
    const can = typeof panel.showPopover === 'function'
    if (open) {
      if (can && !panel.matches(':popover-open')) {
        try {
          panel.showPopover()
        } catch {
          // Already open, or not in the page yet: drawn in place instead.
        }
      }
      place()
    } else if (can && panel.matches(':popover-open')) {
      panel.hidePopover()
    }
  }, [open, place])

  useEffect(() => {
    if (!open || sheet) return
    const again = () => place()
    window.addEventListener('resize', again)
    window.addEventListener('scroll', again, true)
    return () => {
      window.removeEventListener('resize', again)
      window.removeEventListener('scroll', again, true)
    }
  }, [open, sheet, place])

  useEffect(() => {
    if (activeIndex < 0) return
    document.getElementById(`${listId}-${activeIndex}`)?.scrollIntoView?.({ block: 'nearest' })
  }, [activeIndex, listId])

  useEffect(() => {
    if (open && sheet) sheetInput.current?.focus()
  }, [open, sheet])

  function firstEnabled(from = 0, step = 1): string | null {
    for (let index = from; index >= 0 && index < flat.length; index += step) if (!isOff(flat[index])) return flat[index].value
    return null
  }

  function openList() {
    if (disabled || readOnly || open) return
    setSheet(typeof window.matchMedia === 'function' && window.matchMedia(sheetQuery).matches)
    setOpened(query)
    setOpen(true)
    const current = !multiple && chosen[0] && flat.some((option) => option.value === chosen[0]) ? chosen[0] : firstEnabled()
    setActiveValue(current)
  }

  function closeList(refocus = false) {
    setOpen(false)
    setActiveValue(null)
    if (refocus) input.current?.focus()
  }

  /** What the owner did to the chosen, told outside only when it differs. */
  function change(next: string[]) {
    setChosen(next)
    if (next.length !== chosen.length || next.some((item, at) => item !== chosen[at])) onValueChange?.(next)
  }

  function choose(option: ComboOption) {
    if (isOff(option)) return
    remember([option])
    if (!multiple) {
      change([option.value])
      setQuery(option.label)
      setProblem(null)
      closeList(sheet)
      return
    }
    if (chosen.includes(option.value)) remove(option.value)
    else {
      change([...chosen, option.value])
      if (withDefault && fallback === null) setFallback(option.value)
      setQuery('')
    }
  }

  function remove(item: string, announce = false) {
    const next = chosen.filter((other) => other !== item)
    change(next)
    const moved = withDefault && fallback === item ? (next[0] ?? null) : fallback
    if (withDefault && fallback === item) setFallback(moved)
    const parts = [announce ? t('ui.combo.removed', { label: labelOf(item) }) : '', withDefault && fallback === item && moved ? t('ui.combo.defaultMoved', { label: labelOf(moved) }) : '']
    setSaid(parts.filter(Boolean).join(' '))
  }

  function clearSingle() {
    change([])
    setQuery('')
    setProblem(null)
    input.current?.focus()
  }

  /** Leaving a single field: its exact label typed out chooses it; anything else stays, and the form says so. */
  function settle() {
    if (multiple) {
      setQuery('')
      return
    }
    const text = query.trim()
    if (text === '') {
      change([])
      setProblem(null)
      return
    }
    if (chosen[0] && text === labelOf(chosen[0])) {
      setProblem(null)
      return
    }
    const exact = exactOption(searching ? remote.options : options, text)
    if (exact) {
      change([exact.value])
      setQuery(exact.label)
      setProblem(null)
      return
    }
    setProblem(t('ui.combo.fromList'))
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (disabled || readOnly) return
    const step = (by: number) => {
      event.preventDefault()
      if (!open) {
        openList()
        return
      }
      const from = activeIndex < 0 ? (by > 0 ? -1 : flat.length) : activeIndex
      const target = Math.min(flat.length - 1, Math.max(0, from + by))
      const found = firstEnabled(target, by > 0 ? 1 : -1) ?? firstEnabled(target, by > 0 ? -1 : 1)
      if (found) setActiveValue(found)
    }
    switch (event.key) {
      case 'ArrowDown':
        step(1)
        return
      case 'ArrowUp':
        if (event.altKey && open) {
          event.preventDefault()
          closeList()
          return
        }
        step(-1)
        return
      case 'PageDown':
        if (open) step(10)
        return
      case 'PageUp':
        if (open) step(-10)
        return
      case 'Enter':
        if (open && activeIndex >= 0) {
          event.preventDefault()
          choose(flat[activeIndex])
        } else if (open) event.preventDefault()
        return
      case 'Escape':
        if (open) {
          event.preventDefault()
          event.stopPropagation()
          closeList(sheet)
        } else if (query !== opened) {
          // The second Escape takes back what was typed since the list opened.
          event.preventDefault()
          event.stopPropagation()
          setQuery(opened)
        }
        return
      case 'Tab':
        if (open) closeList()
        return
      case 'Backspace':
        if (multiple && query === '' && chosen.length > 0) {
          event.preventDefault()
          remove(chosen[chosen.length - 1], true)
        }
        return
      default:
    }
  }

  // A Form shows the problem itself, on the Field. Outside one, the field does.
  const ownProblem = !form && onValueChange ? problem : null
  const invalid = Boolean(field?.invalid) || ownProblem !== null
  const describedBy = [describedByProp, field?.describedBy, ownProblem && `${made}-problem`].filter(Boolean).join(' ') || undefined
  const formValue = multiple ? JSON.stringify(withDefault ? { values: chosen, default: fallback } : { values: chosen }) : (chosen[0] ?? '')

  // Before the island runs: the server's own select, or a plain field for a list looked up on the server.
  if (!mounted) {
    if (searching) {
      return (
        <div className={cn(controlBox({ invalid, readOnly, disabled }), className)}>
          <input
            id={controlId}
            name={name}
            defaultValue={multiple ? chosen.join(', ') : chosen[0]}
            placeholder={placeholder}
            required={required}
            readOnly={readOnly}
            disabled={disabled}
            aria-invalid={invalid || undefined}
            aria-describedby={describedBy}
            autoComplete="off"
            className={innerInput}
          />
        </div>
      )
    }
    const loose = options.filter((option) => !option.group || !groups.some((group) => group.id === option.group))
    return (
      <div className={cn(controlBox({ invalid, readOnly, disabled }), className)}>
        <select
          id={controlId}
          name={name}
          multiple={multiple}
          defaultValue={multiple ? chosen : (chosen[0] ?? '')}
          required={required}
          disabled={disabled}
          aria-invalid={invalid || undefined}
          aria-describedby={describedBy}
          className={cn('min-h-[inherit] w-full min-w-0 appearance-none bg-transparent py-2 pr-10 pl-3 text-foreground outline-none', multiple && 'min-h-32')}
        >
          {!multiple && <option value="">{placeholder ?? ''}</option>}
          {loose.map(optionTag)}
          {groups.map((group) => {
            const inGroup = options.filter((option) => option.group === group.id)
            return inGroup.length === 0 ? null : (
              <optgroup key={group.id} label={group.label}>
                {inGroup.map(optionTag)}
              </optgroup>
            )
          })}
        </select>
        {!multiple && <Icon name="chevrons-up-down" className="pointer-events-none absolute right-3 text-muted-foreground" />}
      </div>
    )
  }

  const comboInput = (ref: React.RefObject<HTMLInputElement | null>, inSheet: boolean) => (
    <input
      ref={ref}
      id={inSheet ? `${made}-sheet` : controlId}
      type="text"
      role="combobox"
      aria-expanded={open}
      aria-controls={listId}
      aria-autocomplete="list"
      aria-activedescendant={open && activeIndex >= 0 ? optionId(activeIndex) : undefined}
      aria-describedby={inSheet ? undefined : describedBy}
      aria-invalid={invalid || undefined}
      aria-required={required || undefined}
      aria-label={inSheet ? label : undefined}
      value={query}
      placeholder={placeholder}
      readOnly={readOnly}
      disabled={disabled}
      autoComplete="off"
      autoCapitalize="off"
      spellCheck={false}
      onChange={(event) => {
        setQuery(event.currentTarget.value)
        if (problem) setProblem(null)
        if (!open) {
          setSheet(typeof window.matchMedia === 'function' && window.matchMedia(sheetQuery).matches)
          setOpened(query)
          setOpen(true)
        }
        setActiveValue(null)
      }}
      onKeyDown={onKeyDown}
      onClick={() => {
        if (!open) openList()
      }}
      onBlur={(event) => {
        // Focus moving within the field's own parts (the sheet, Clear) is not leaving it.
        const next = event.relatedTarget
        if (next instanceof Node && (box.current?.contains(next) || pop.current?.contains(next))) return
        if (open) closeList()
        settle()
      }}
      className={cn(innerInput, 'pr-2')}
    />
  )

  const flatIndexOf = new Map(flat.map((option, index) => [option.value, index]))
  const shownList = (
    // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a native select cannot hold the typed search, the groups' held headings or the marked matches; this is the ARIA listbox the combobox pattern names
    <div role="listbox" id={listId} aria-label={label || undefined} aria-multiselectable={multiple || undefined} className="py-1">
      {list.groups.map((group) => {
        const body = group.options.map((option) => {
          const index = flatIndexOf.get(option.value) ?? 0
          const off = isOff(option)
          const picked = chosen.includes(option.value)
          const reason = option.disabledReason ?? (atMax && !picked ? t('ui.combo.max', { max: max ?? 0 }) : undefined)
          return (
            // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/interactive-supports-focus -- the keys are the combobox input's: focus stays there and aria-activedescendant points here, as the ARIA pattern has it
            <div
              key={option.value}
              id={optionId(index)}
              // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an option of the ARIA listbox above, which a native option cannot be
              role="option"
              aria-selected={picked}
              aria-disabled={off || undefined}
              lang={option.lang}
              onMouseDown={(event) => event.preventDefault()}
              onMouseMove={() => {
                if (!off && activeValue !== option.value) setActiveValue(option.value)
              }}
              onClick={() => choose(option)}
              className={cn(
                'mx-1 flex min-h-9 cursor-pointer items-start gap-2.5 rounded-md px-2.5 py-2 text-sm pointer-coarse:min-h-11',
                index === activeIndex && 'bg-selected',
                off && 'cursor-not-allowed',
              )}
            >
              {multiple ? (
                <span aria-hidden="true" className={cn('mt-0.5 flex size-4 shrink-0 items-center justify-center rounded-[4px] border', picked ? 'border-primary bg-primary text-primary-foreground' : 'border-input bg-field')}>
                  {picked && <Icon name="check" className="size-3" />}
                </span>
              ) : (
                <Icon name="check" className={cn('mt-0.5 text-link', !picked && 'invisible')} />
              )}
              <span className="min-w-0 flex-1">
                <span className={cn('block break-words', off ? 'text-disabled-foreground' : 'text-foreground')}>
                  <Marked label={option.label} query={searching ? query : filterText} />
                </span>
                {option.description && <span className="mt-0.5 block text-[13px]/[18px] text-muted-foreground">{option.description}</span>}
                {off && reason && <span className="mt-0.5 block text-[13px]/[18px] text-muted-foreground">{reason}</span>}
              </span>
            </div>
          )
        })
        if (group.label === null) return <Fragment key="loose">{body}</Fragment>
        const headingId = `${listId}-g-${group.id}`
        return (
          // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- a group of options inside the ARIA listbox, named by its heading
          <div key={group.id} role="group" aria-labelledby={headingId}>
            <div role="presentation" id={headingId} className="sticky top-0 z-10 bg-popover px-3.5 pt-2 pb-1 text-xs font-semibold text-muted-foreground">
              {group.label}
            </div>
            {body}
          </div>
        )
      })}
    </div>
  )

  const emptyNow = list.total === 0 && !(searching && remote.state === 'searching') && !(searching && remote.state === 'failed')
  const panel = (
    <div
      ref={pop}
      id={`${listId}-panel`}
      popover="manual"
      hidden={!open}
      data-sheet={sheet ? '' : undefined}
      className={cn(
        'z-50 overflow-y-auto rounded-2xl border bg-popover p-0 text-popover-foreground shadow-raised',
        // Where the browser has no popover, it is drawn in place, under the field.
        'absolute top-full left-0 mt-1 max-h-80 w-full min-w-[280px]',
        sheet && 'fixed! inset-0! m-0! flex max-h-none! w-auto! min-w-0 flex-col rounded-none border-0 pb-[env(safe-area-inset-bottom)]',
      )}
    >
      {sheet && (
        <div className="sticky top-0 z-20 flex items-center gap-2 border-b bg-popover p-3">
          <div className={cn(controlBox({}), 'flex-1')}>
            <Icon name="search" className="ml-3 text-muted-foreground" />
            {comboInput(sheetInput, true)}
          </div>
          <IconButton icon="x" label={t('ui.dialog.close')} tooltip={false} onClick={() => closeList(true)} />
        </div>
      )}
      {shownList}
      {searching && remote.state === 'searching' && list.total === 0 && (
        <p className="flex items-center gap-2 px-3.5 py-3 text-sm text-muted-foreground">
          <Icon name="loader-circle" className="animate-spin" />
          {t('ui.combo.searching')}
        </p>
      )}
      {searching && remote.state === 'failed' && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3.5 py-3 text-sm">
          <span className="text-danger">{t('ui.combo.failed')}</span>
          <button type="button" onMouseDown={(event) => event.preventDefault()} onClick={() => setRetry((count) => count + 1)} className="font-semibold text-link underline underline-offset-2">
            {t('ui.combo.retry')}
          </button>
        </div>
      )}
      {emptyNow && (
        <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-3.5 py-3 text-sm text-muted-foreground">
          <span className="text-pretty">
            {emptyText ?? t('ui.combo.empty')} {t('ui.combo.emptyHint')}
          </span>
          <button
            type="button"
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => {
              setQuery('')
              ;(sheet ? sheetInput : input).current?.focus()
            }}
            className="font-semibold text-link underline underline-offset-2"
          >
            {t('ui.combo.clear')}
          </button>
        </div>
      )}
      {list.total > list.shown && <p className="border-t px-3.5 py-2.5 text-[13px]/[18px] text-pretty text-muted-foreground">{t('ui.combo.capped', { shown: list.shown, total: list.total })}</p>}
      {sheet && multiple && (
        <div className="sticky bottom-0 mt-auto border-t bg-popover p-3">
          <button
            type="button"
            onClick={() => closeList(true)}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-md bg-primary px-4 text-sm font-semibold text-primary-foreground"
          >
            {t('ui.combo.done', { count: chosen.length })}
          </button>
        </div>
      )}
    </div>
  )

  return (
    <div className={cn('relative flex min-w-0 flex-col', className)} data-combobox="">
      <input
        type="hidden"
        name={name}
        data-kind={multiple ? 'json' : 'text'}
        data-step-up={field?.stepUp ? '' : undefined}
        data-managed=""
        data-required={required ? '' : undefined}
        data-empty={multiple ? 'chooseSome' : 'choose'}
        data-problem={problem ?? undefined}
        value={formValue}
      />
      <div ref={box} className={controlBox({ invalid, readOnly, disabled })}>
        {comboInput(input, false)}
        {!multiple && chosen[0] && !readOnly && !disabled && (
          <IconButton icon="x" label={t('ui.combo.clearNamed', { label: labelOf(chosen[0]) })} size="sm" tooltip={false} onClick={clearSingle} className="shrink-0" />
        )}
        <Icon name="chevrons-up-down" className="pointer-events-none mr-3 text-muted-foreground" />
        {panel}
      </div>
      {ownProblem && (
        <p id={`${made}-problem`} className="mt-1 text-sm font-medium text-danger">
          <span className="sr-only">{t('ui.errorPrefix')} </span>
          {ownProblem}
        </p>
      )}
      {multiple && chosen.length > 0 && (
        <ul aria-label={t('ui.combo.chosen', { label })} className={cn('mt-2', withDefault ? 'flex flex-col divide-y rounded-md border' : 'flex flex-wrap gap-1.5')}>
          {chosen.map((item) =>
            withDefault ? (
              <li key={item} className="flex min-h-10 items-center gap-3 px-3 py-1.5 text-sm">
                <span className="min-w-0 flex-1 break-words">{labelOf(item)}</span>
                <label className="flex shrink-0 cursor-pointer items-center gap-1.5 text-[13px]/[18px] text-muted-foreground pointer-coarse:min-h-11">
                  <input
                    type="radio"
                    name={withDefault.name ?? `${name ?? controlId}.default`}
                    value={item}
                    checked={fallback === item}
                    disabled={disabled || readOnly}
                    onChange={() => setFallback(item)}
                    className="size-4 cursor-pointer accent-primary"
                  />
                  {withDefault.label ?? t('ui.combo.default')}
                  <span className="sr-only">, {labelOf(item)}</span>
                </label>
                <IconButton icon="x" size="sm" tooltip={false} label={t('ui.combo.remove', { label: labelOf(item) })} disabled={disabled || readOnly} onClick={() => remove(item, true)} />
              </li>
            ) : (
              <li key={item} className="inline-flex max-w-full items-center gap-1 rounded-full bg-muted py-0 pr-0.5 pl-2.5 text-[13px]/[18px] text-foreground">
                <span className="min-w-0 break-words">{labelOf(item)}</span>
                {/* 24px, the smallest target the admin draws (2.7), and 44px to touch through its pseudo-element. */}
                <button
                  type="button"
                  aria-label={t('ui.combo.remove', { label: labelOf(item) })}
                  disabled={disabled || readOnly}
                  onClick={() => remove(item, true)}
                  className="relative flex size-6 shrink-0 items-center justify-center rounded-full text-muted-foreground transition-control hover:bg-accent hover:text-foreground pointer-coarse:after:absolute pointer-coarse:after:size-11"
                >
                  <Icon name="x" className="size-3" />
                </button>
              </li>
            ),
          )}
        </ul>
      )}
      <p aria-live="polite" className="sr-only">
        {said || spoken}
      </p>
    </div>
  )
}
