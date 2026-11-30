import { foldText, wordsOf } from '../form/combo-match'
import type { AdminRoute } from '../form/types'

/**
 * A list's state lives in its address (the admin UI spec, 5.4), so a
 * filtered view survives a reload, can be shared, and comes back with
 * Back: q, sort, dir, page, size, each filter by its own key
 * (status=failed&app=billing), cursor for logs, and open for a row in a
 * drawer. Pure functions, the same on the server, in the browser and in a
 * test.
 */

export type SortDir = 'asc' | 'desc'

export type FilterOption = { value: string; label: string; group?: string }

/**
 * One filter of a list's toolbar, which also says what its values may be.
 * select: one value of its options. multi: several of them. combobox: many
 * values (people, apps, categories), from its options or looked up on the
 * server. boolean: on (?key=yes) or off. date-range: from and to, as
 * dates in CT (?from=2026-11-01&to=2026-11-21); one per list.
 */
export type FilterDef = {
  key: string
  label: string
  type: 'select' | 'multi' | 'combobox' | 'date-range' | 'boolean'
  options?: readonly FilterOption[]
  searchRoute?: AdminRoute
}

/** Everything a list shows, as its address says it, checked. Plain data, so it crosses to a client island as it is. */
export type ListState = {
  /** The list's own address, without its query: "/admin/monitors". */
  path: string
  q: string
  /** A column's key, or null for the list's own order. */
  sort: string | null
  dir: SortDir
  /** From 1. */
  page: number
  size: number
  /** Each filter's values, by its key. A date range's are [from, to], either one "" when it is open. */
  filters: Readonly<Record<string, readonly string[]>>
  /** For a log's Older and Newer, in place of page. */
  cursor: string | null
  /** The row open in a drawer, by its key. */
  open: string | null
  /** Other parameters every link of the list carries, as a demo's ?demo=slow. */
  keep: Readonly<Record<string, string>>
  /** What the address leaves out. */
  defaults: { sort: string | null; dir: SortDir; size: number }
  /** The page sizes the list offers. */
  sizes: readonly number[]
  /** The keys of its date-range filters, whose values travel as from and to. */
  ranges: readonly string[]
}

export type ListOptions = {
  /** The list's own address, without its query. */
  path: string
  /** The column keys it may be sorted by. Anything else in the address falls back to the default. */
  sorts?: readonly string[]
  /** The order it starts in. Left out, the server's own order. */
  sort?: { key: string; dir?: SortDir }
  filters?: readonly FilterDef[]
  /** The page sizes offered: 25, 50 and 100 unless set. */
  sizes?: readonly number[]
  /** The size a page starts at: the first of sizes unless set. */
  size?: number
  /** Other parameters the list's links keep, by name. */
  keep?: readonly string[]
}

/** What Next hands a page as its searchParams, or the browser's own. */
export type SearchParamsLike = URLSearchParams | Readonly<Record<string, string | readonly string[] | undefined>>

const longest = { q: 200, value: 200, cursor: 500, open: 200, values: 50 } as const

/** Every value a name has in the address, in order. */
function valuesOf(params: SearchParamsLike, name: string): string[] {
  if (params instanceof URLSearchParams) return params.getAll(name)
  const value = Object.hasOwn(params, name) ? params[name] : undefined
  if (value === undefined) return []
  return (Array.isArray(value) ? value : [value]).filter((item): item is string => typeof item === 'string')
}

const first = (params: SearchParamsLike, name: string) => valuesOf(params, name)[0]

/** Text with no control characters, as an address may carry anything. */
const clean = (value: string, most: number) => value.replace(/\p{Cc}/gu, '').trim().slice(0, most)

/** A day as the address writes it, 2026-11-21, when it is a real day of the calendar. */
export function isDay(value: string): boolean {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value)
  if (!match) return false
  const [year, month, day] = [Number(match[1]), Number(match[2]), Number(match[3])]
  const date = new Date(Date.UTC(year, month - 1, day))
  return date.getUTCFullYear() === year && date.getUTCMonth() === month - 1 && date.getUTCDate() === day
}

/** One filter's values from the address, checked against what it allows. */
function readFilter(params: SearchParamsLike, def: FilterDef): string[] {
  const allowed = def.options ? new Set(def.options.map((option) => option.value)) : null
  if (def.type === 'date-range') {
    const from = clean(first(params, 'from') ?? '', 10)
    const to = clean(first(params, 'to') ?? '', 10)
    const range = [isDay(from) ? from : '', isDay(to) ? to : '']
    if (range[0] === '' && range[1] === '') return []
    // A range given backwards means the same days.
    return range[0] !== '' && range[1] !== '' && range[0] > range[1] ? [range[1], range[0]] : range
  }
  if (def.type === 'boolean') return first(params, def.key) === 'yes' ? ['yes'] : []
  const given = valuesOf(params, def.key)
    .map((value) => clean(value, longest.value))
    .filter((value) => value !== '' && (allowed === null ? def.type === 'combobox' : allowed.has(value)))
  const unique = [...new Set(given)]
  return def.type === 'select' ? unique.slice(0, 1) : unique.slice(0, longest.values)
}

/**
 * Reads and checks a list's state from its address (5.4): a value that is
 * not allowed falls back to the default, page is at least 1, size is one
 * of the sizes, and a filter keeps only the values it allows.
 */
export function readListParams(params: SearchParamsLike, options: ListOptions): ListState {
  const sizes = options.sizes && options.sizes.length > 0 ? [...options.sizes] : [25, 50, 100]
  const defaultSize = options.size !== undefined && sizes.includes(options.size) ? options.size : sizes[0]
  const sorts = new Set(options.sorts ?? [])
  const defaultSort = options.sort && sorts.has(options.sort.key) ? options.sort.key : null
  const defaultDir: SortDir = options.sort?.dir === 'desc' ? 'desc' : 'asc'

  const asked = first(params, 'sort')
  const sort = asked !== undefined && sorts.has(asked) ? asked : defaultSort
  const askedDir = first(params, 'dir')
  const dir: SortDir = askedDir === 'asc' || askedDir === 'desc' ? askedDir : sort === defaultSort ? defaultDir : 'asc'
  const page = Number.parseInt(first(params, 'page') ?? '', 10)
  const size = Number.parseInt(first(params, 'size') ?? '', 10)

  const filters: Record<string, readonly string[]> = {}
  for (const def of options.filters ?? []) {
    const values = readFilter(params, def)
    if (values.length > 0) filters[def.key] = values
  }
  const keep: Record<string, string> = {}
  for (const name of options.keep ?? []) {
    const value = first(params, name)
    if (value !== undefined && clean(value, longest.value) !== '') keep[name] = clean(value, longest.value)
  }
  const cursor = clean(first(params, 'cursor') ?? '', longest.cursor)
  const open = clean(first(params, 'open') ?? '', longest.open)
  return {
    path: options.path,
    q: clean(first(params, 'q') ?? '', longest.q),
    sort,
    dir,
    page: Number.isSafeInteger(page) && page >= 1 ? Math.min(page, 100_000) : 1,
    size: sizes.includes(size) ? size : defaultSize,
    filters,
    cursor: cursor === '' ? null : cursor,
    open: open === '' ? null : open,
    keep,
    defaults: { sort: defaultSort, dir: defaultDir, size: defaultSize },
    sizes,
    ranges: (options.filters ?? []).filter((def) => def.type === 'date-range').map((def) => def.key),
  }
}

export type ListChanges = {
  q?: string
  sort?: string | null
  dir?: SortDir
  page?: number
  size?: number
  /** A filter's values, by its key; null or none takes it off. A date range's are [from, to]. */
  filters?: Readonly<Record<string, readonly string[] | null>>
  cursor?: string | null
  /** The row to open in a drawer, or null to close it. Left out, any change closes it. */
  open?: string | null
  /** Takes the search and every filter off. */
  clear?: boolean
}

/** The date-range filters' parameters, which every list shares: one range per list. */
const rangeNames = ['from', 'to'] as const

/**
 * A link to the same list with some of its state changed (5.4). Changing
 * the search, a filter, the sort or the page size goes back to page 1;
 * anything but open closes a drawer. Defaults are left out of the address,
 * so the plain list is its own path.
 */
export function listHref(list: ListState, changes: ListChanges = {}): string {
  const filters: Record<string, readonly string[]> = changes.clear ? {} : { ...list.filters }
  for (const [key, values] of Object.entries(changes.filters ?? {})) {
    if (values === null || values.every((value) => value === '')) delete filters[key]
    else filters[key] = values
  }
  const q = changes.clear ? '' : (changes.q ?? list.q)
  const sort = changes.sort !== undefined ? changes.sort : list.sort
  const dir = changes.dir ?? (changes.sort !== undefined && changes.sort !== list.sort ? 'asc' : list.dir)
  const size = changes.size ?? list.size
  const reset = changes.clear || changes.q !== undefined || changes.filters !== undefined || changes.sort !== undefined || changes.dir !== undefined || changes.size !== undefined
  const page = reset ? 1 : (changes.page ?? list.page)
  const cursor = reset ? null : changes.cursor !== undefined ? changes.cursor : list.cursor
  const open = changes.open !== undefined ? changes.open : null

  const query = new URLSearchParams()
  if (q !== '') query.set('q', q)
  for (const [key, values] of Object.entries(filters)) {
    if (list.ranges.includes(key)) {
      rangeNames.forEach((name, at) => {
        if (values[at]) query.set(name, values[at])
      })
    } else for (const value of values) query.append(key, value)
  }
  if (sort !== list.defaults.sort || dir !== list.defaults.dir) {
    if (sort !== null) query.set('sort', sort)
    if (sort !== null || dir !== list.defaults.dir) query.set('dir', dir)
  }
  if (size !== list.defaults.size) query.set('size', String(size))
  if (page > 1 && cursor === null) query.set('page', String(page))
  if (cursor !== null) query.set('cursor', cursor)
  if (open !== null) query.set('open', open)
  for (const [name, value] of Object.entries(list.keep)) query.set(name, value)
  const text = query.toString()
  return text === '' ? list.path : `${list.path}?${text}`
}

/** Whether the search or any filter is on: what tells "No results" from "No data yet". */
export function isFiltered(list: ListState): boolean {
  return list.q !== '' || Object.values(list.filters).some((values) => values.length > 0)
}

/** How many pages a total makes at this page size, at least one. */
export function pageCount(total: number, size: number): number {
  return Math.max(1, Math.ceil(Math.max(0, total) / Math.max(1, size)))
}

/** The hidden inputs a GET form needs to keep the rest of a list's state as it changes one part. */
export function keptFields(list: ListState, leave: readonly string[]): { name: string; value: string }[] {
  const out: { name: string; value: string }[] = []
  const skip = new Set(leave)
  if (!skip.has('q') && list.q !== '') out.push({ name: 'q', value: list.q })
  for (const [key, values] of Object.entries(list.filters)) {
    if (skip.has(key)) continue
    if (list.ranges.includes(key)) {
      rangeNames.forEach((name, at) => {
        if (values[at] && !skip.has(name)) out.push({ name, value: values[at] })
      })
    } else for (const value of values) out.push({ name: key, value })
  }
  if (!skip.has('sort') && (list.sort !== list.defaults.sort || list.dir !== list.defaults.dir)) {
    if (list.sort !== null) out.push({ name: 'sort', value: list.sort })
    out.push({ name: 'dir', value: list.dir })
  }
  if (!skip.has('size') && list.size !== list.defaults.size) out.push({ name: 'size', value: String(list.size) })
  for (const [name, value] of Object.entries(list.keep)) if (!skip.has(name)) out.push({ name, value })
  return out
}

/** One row as the browser filters it: its key, and what search, filters and sorts read. */
export type ListRow = { key: string; values: Readonly<Record<string, string | number | null>>; group?: string }

/** Whether a row matches what was typed: every word typed starts a word of one of its values, case and accents aside, as Combobox matches. */
export function rowMatches(row: ListRow, q: string): boolean {
  const typed = wordsOf(q)
  if (typed.length === 0) return true
  const words = Object.values(row.values).flatMap((value) => (value === null ? [] : wordsOf(String(value))))
  return typed.every((part) => words.some((word) => word.startsWith(part)))
}

/** Whether a row passes every filter on: a value of its own among a filter's values, on for a boolean, inside a date range. */
export function rowPasses(row: ListRow, list: ListState, defs: readonly FilterDef[]): boolean {
  for (const def of defs) {
    const wanted = Object.hasOwn(list.filters, def.key) ? list.filters[def.key] : []
    if (wanted.length === 0) continue
    const own = Object.hasOwn(row.values, def.key) ? row.values[def.key] : null
    if (def.type === 'boolean') {
      if (own === null || own === '' || own === 0 || own === 'no' || own === 'false') return false
      continue
    }
    if (def.type === 'date-range') {
      // The row's value is a time or a day; it is read as its day in CT by whoever made the values.
      const day = own === null ? '' : String(own).slice(0, 10)
      if (!isDay(day)) return false
      if (wanted[0] && day < wanted[0]) return false
      // "to" covers its whole day.
      if (wanted[1] && day > wanted[1]) return false
      continue
    }
    const mine = own === null ? [] : String(own).split('\n')
    if (!mine.some((value) => wanted.includes(value))) return false
  }
  return true
}

/**
 * The rows a list shows, in order, as the server would: those that match
 * the search and pass the filters, sorted by the sort column (no value
 * last, either way), inside their groups when they have them. The page is
 * cut from these by the caller.
 */
export function applyList<Row extends ListRow>(rows: readonly Row[], list: ListState, defs: readonly FilterDef[], locale: string): Row[] {
  const kept = rows.filter((row) => rowMatches(row, list.q) && rowPasses(row, list, defs))
  if (list.sort === null) return kept
  const key = list.sort
  const collator = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' })
  const sign = list.dir === 'desc' ? -1 : 1
  const order = new Map(kept.map((row, at) => [row.key, at]))
  return kept.toSorted((a, b) => {
    const x = Object.hasOwn(a.values, key) ? a.values[key] : null
    const y = Object.hasOwn(b.values, key) ? b.values[key] : null
    if (x === null || y === null || x === '' || y === '') {
      if ((x === null || x === '') && (y === null || y === '')) return (order.get(a.key) ?? 0) - (order.get(b.key) ?? 0)
      return x === null || x === '' ? 1 : -1
    }
    const by = typeof x === 'number' && typeof y === 'number' ? x - y : collator.compare(foldText(String(x)), foldText(String(y)))
    return by === 0 ? (order.get(a.key) ?? 0) - (order.get(b.key) ?? 0) : by * sign
  })
}
