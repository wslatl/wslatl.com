import { cn } from '../../../lib/cn'
import type { Locale } from '../../../i18n/config'
import type { AdminText } from '../../text'
import { chipLink } from '../control'
import { shortDate } from '../format'
import { Icon } from '../icon'
import { listHref, type FilterDef, type ListState } from './list'
import { SelectAll } from '../lazy'

/**
 * The parts of a Table that the server draws and that a list filtered in
 * the browser draws again as the owner types: its head, its group
 * headings and its chips. No hooks and nothing of the server's; the words
 * come in with t.
 */

/** What the head needs of a column: plain values, so they cross to the browser. */
export type HeadColumn = {
  key: string
  header: string
  short?: string
  align?: 'start' | 'end'
  sortable?: boolean
  priority?: 1 | 2 | 3
  width?: 'auto' | 'xs' | 'sm' | 'md' | 'lg'
}

/**
 * The roles a table's parts carry outright (4.31): under a 640px table its
 * rows are drawn as cards by CSS, and Safari and Chrome can drop a table's
 * semantics when its parts change display, so each part says what it is.
 * Spread onto the element: {...roles.cell}.
 */
export const roles = {
  table: { role: 'table' },
  rowgroup: { role: 'rowgroup' },
  row: { role: 'row' },
  columnheader: { role: 'columnheader' },
  rowheader: { role: 'rowheader' },
  cell: { role: 'cell' },
} as const

export type TableShape = { selectable: boolean; details: boolean; actions: boolean; compact: boolean; phone: 'cards' | 'scroll' }

const widths = { auto: '', xs: 'w-16', sm: 'w-28', md: 'w-44', lg: 'w-64' } as const

/** A cell's padding: 12px by 16px, or 8px by 12px for a compact log. */
export const cellPad = (compact: boolean) => (compact ? 'px-3 py-2' : 'px-4 py-3')

/** How many columns a row spans: the checkbox, the expander, the columns and the actions. */
export const columnCount = (columns: readonly HeadColumn[], shape: TableShape) => columns.length + (shape.selectable ? 1 : 0) + (shape.details ? 1 : 0) + (shape.actions ? 1 : 0)

/**
 * The head (4.31): 12/16, 600, Secondary, sentence case and wrapping, held
 * at the top of the window while the table scrolls with the page. A
 * sortable header is a link that sets sort and dir, since sorting happens
 * where the list is read; the sorted one shows its arrow and carries
 * aria-sort, the others a faint two-way arrow on hover and focus.
 */
export function TableHeadView({ columns, list, shape, t }: { columns: readonly HeadColumn[]; list: ListState; shape: TableShape; t: AdminText }) {
  const pad = shape.compact ? 'px-3 py-2' : 'px-4 py-2.5'
  return (
    <thead {...roles.rowgroup}>
      <tr {...roles.row}>
        {shape.selectable && (
          <th {...roles.columnheader} scope="col" className={cn('admin-table-head w-12', pad)}>
            <SelectAll label={t('ui.selectAll')} />
          </th>
        )}
        {shape.details && (
          <th {...roles.columnheader} scope="col" className={cn('admin-table-head w-12', pad)}>
            <span className="sr-only">{t('ui.table.details')}</span>
          </th>
        )}
        {columns.map((column) => {
          const sorted = list.sort === column.key
          const text = column.short ? (
            <abbr title={column.header} className="no-underline">
              {column.short}
            </abbr>
          ) : (
            column.header
          )
          return (
            <th
              key={column.key}
              {...roles.columnheader}
              scope="col"
              aria-sort={sorted ? (list.dir === 'asc' ? 'ascending' : 'descending') : undefined}
              data-priority={column.priority ?? 1}
              className={cn('admin-table-head text-xs font-semibold text-pretty text-muted-foreground', pad, column.align === 'end' ? 'text-right' : 'text-left', widths[column.width ?? 'auto'])}
            >
              {column.sortable ? (
                <a
                  href={listHref(list, { sort: column.key, dir: sorted && list.dir === 'asc' ? 'desc' : 'asc' })}
                  data-list-link=""
                  className={cn(
                    'group/sort inline-flex min-h-6 items-center gap-1 rounded-md transition-control pointer-coarse:min-h-11 hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
                    sorted && 'text-foreground',
                    column.align === 'end' && 'flex-row-reverse',
                  )}
                >
                  <span>{text}</span>
                  <Icon name={sorted ? (list.dir === 'asc' ? 'arrow-up' : 'arrow-down') : 'arrow-up-down'} className={cn('size-3.5', !sorted && 'opacity-0 group-hover/sort:opacity-100 group-focus-visible/sort:opacity-100')} />
                </a>
              ) : (
                text
              )}
            </th>
          )
        })}
        {shape.actions && (
          <th {...roles.columnheader} scope="col" className={cn('admin-table-head', shape.compact ? 'px-2 py-2' : 'px-3 py-2.5')}>
            <span className="sr-only">{t('ui.table.actions')}</span>
          </th>
        )}
      </tr>
    </thead>
  )
}

/**
 * A group's heading row (4.31): a th scope="rowgroup" across every column,
 * the label and its count in Secondary, "Core Infrastructure, 5 monitors",
 * on the Fill. On a phone it is the heading line over the group's cards.
 */
export function GroupHeadingView({ label, count, span, compact }: { label: string; count: string; span: number; compact: boolean }) {
  return (
    <tr {...roles.row} data-group-row="">
      <th {...roles.rowheader} scope="rowgroup" colSpan={span} className={cn('border-b bg-muted text-left text-sm font-semibold text-foreground', cellPad(compact))}>
        {label}
        <span className="font-normal text-muted-foreground">, {count}</span>
      </th>
    </tr>
  )
}

export type Chip = { label: string; removeHref: string }

/** A day of the address in words: "Nov 21". */
export function dayText(value: string, locale: string, now: number): string {
  const [year, month, day] = value.split('-').map(Number)
  // Noon UTC is the same day in CT.
  return shortDate(new Date(Date.UTC(year, month - 1, day, 12)), now, locale as Locale)
}

/** The search and every filter on, as chips that each take one off. */
export function chipsOf(list: ListState, defs: readonly FilterDef[], t: AdminText, locale: string, now: number): Chip[] {
  const chips: Chip[] = []
  if (list.q !== '') chips.push({ label: t('ui.table.searchChip', { q: list.q }), removeHref: listHref(list, { q: '' }) })
  for (const def of defs) {
    const values = Object.hasOwn(list.filters, def.key) ? list.filters[def.key] : []
    if (values.length === 0) continue
    if (def.type === 'date-range') {
      const [from, to] = values
      const range = from && to ? t('ui.table.range', { from: dayText(from, locale, now), to: dayText(to, locale, now) }) : from ? t('ui.table.since', { from: dayText(from, locale, now) }) : t('ui.table.until', { to: dayText(to, locale, now) })
      chips.push({ label: t('ui.table.chip', { label: def.label, value: range }), removeHref: listHref(list, { filters: { [def.key]: null } }) })
      continue
    }
    if (def.type === 'boolean') {
      chips.push({ label: def.label, removeHref: listHref(list, { filters: { [def.key]: null } }) })
      continue
    }
    for (const value of values) {
      const label = def.options?.find((option) => option.value === value)?.label ?? value
      chips.push({ label: t('ui.table.chip', { label: def.label, value: label }), removeHref: listHref(list, { filters: { [def.key]: values.filter((other) => other !== value) } }) })
    }
  }
  return chips
}

/** The active filters under the toolbar: links on the Fill, in full corners, each with its Remove, then Clear all. */
export function ChipsView({ chips, list, t }: { chips: readonly Chip[]; list: ListState; t: AdminText }) {
  if (chips.length === 0) return null
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b px-4 py-2.5">
      <ul aria-label={t('ui.activeFilters')} className="flex flex-wrap gap-2">
        {chips.map((chip) => (
          <li key={chip.removeHref}>
            <a href={chip.removeHref} data-list-link="" aria-label={t('ui.removeFilter', { label: chip.label })} className={chipLink}>
              {chip.label}
              <Icon name="x" className="size-3.5" />
            </a>
          </li>
        ))}
      </ul>
      <a
        href={listHref(list, { clear: true })}
        data-list-link=""
        className="inline-flex min-h-6 items-center rounded-md text-sm font-medium text-link underline decoration-link/50 underline-offset-2 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-coarse:min-h-11"
      >
        {t('ui.clearAll')}
      </a>
    </div>
  )
}
