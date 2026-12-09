import Link from 'next/link'
import { Fragment } from 'react'
import { cn } from '../../../lib/cn'
import type { AdminText } from '../../text'
import { adminTimeZone } from '../../text'
import { contentText } from '../../server/page-language'
import { viewPref } from '../../server/view-prefs'
import type { ActionDescriptor, MenuItem, Separator } from '../action/types'
import { Button, buttonVariants } from '../button'
import { chipLink, controlBox, innerInput, innerSelect } from '../control'
import { EmptyState, type EmptyStateProps } from '../empty-state'
import { Icon } from '../icon'
import { ActionButton, BulkBar, Checkbox, ColumnsMenu, Combobox, RowExpander, RowSelect } from '../lazy'
import { Menu } from '../menu'
import { ClientRows } from './client-rows'
import { applyList, isFiltered, keptFields, listHref, type FilterDef, type ListState } from './list'
import { Pagination } from './pagination'
import { FilterToggle, FrameAlert, FrameCount, TableFrame } from './table-frame'
import type { BulkAction } from './table-select'
import { ChipsView, GroupHeadingView, TableHeadView, cellPad, chipsOf, columnCount, roles, type HeadColumn, type TableShape } from './table-view'
import type { ViewPref } from './view'

export type Column<Row> = {
  /** Also the sort key in the address. */
  key: string
  header: string
  /** A short header, where the long one would be the widest thing in the column in some language; the long one is then its abbr title and in the caption. */
  short?: string
  cell: (row: Row) => React.ReactNode
  /** Numbers and actions at the end. */
  align?: 'start' | 'end'
  sortable?: boolean
  /** 1: always. 2: from a 640px table. 3: from a 960px table. */
  priority?: 1 | 2 | 3
  width?: 'auto' | 'xs' | 'sm' | 'md' | 'lg'
  /** The key column: a th scope="row", never truncated, holding the row's link. */
  rowHeader?: boolean
  /** The key column's second line, in Secondary and outside its link: a URL, an email. */
  secondary?: (row: Row) => React.ReactNode
  /** Its place in a row drawn as a card on a phone. Left out, meta for a column of priority 1, else none. */
  card?: 'title' | 'subtitle' | 'badge' | 'meta' | 'none'
  /** The cell's language, when it is content: an English guide's title in a German admin. */
  lang?: (row: Row) => string | undefined
  /** Listed in the Columns menu; the key column never is. */
  hideable?: boolean
  hiddenByDefault?: boolean
  /** What an empty cell says: "Never". "None" unless set. */
  empty?: string
}

export type { BulkAction } from './table-select'

export type TableProps<Row> = {
  /** What the table is, for screen readers: its caption (visually hidden) and its frame's name. */
  caption: string
  columns: Column<Row>[]
  rows: Row[]
  rowKey: (row: Row) => string
  /** The row's name: "Actions for {name}", "Select {name}". */
  rowLabel: (row: Row) => string
  /** The whole row opens this: the row's own page. */
  rowHref?: (row: Row) => string
  /** The row opens a RowDrawer in this page, at the list's address plus ?open=<row key>. */
  rowDrawer?: { param?: string }
  /** A row that expands in place: details of a few lines. */
  rowDetails?: (row: Row) => React.ReactNode
  rowActions?: (row: Row) => (ActionDescriptor | Separator)[]
  /** buttons: the first two actions as labelled buttons from a 960px table, the rest in the Menu. */
  rowActionsAs?: 'menu' | 'buttons'
  /** Rows under headings, in the app's order, in place of rows. */
  groups?: { key: string; label: string; count?: number; rows: Row[] }[]
  /** Names the table's ids and its remembered columns. */
  id?: string
  /** From readListParams. */
  list: ListState
  /** client: every row is sent (at most 1,000) and filtered, sorted and paged in the browser, its state still in the address. */
  filtering?: 'server' | 'client'
  /** For filtering in the browser: what search, filters and sorts read for each row. */
  values?: (row: Row) => Record<string, string | number | null>
  /** null when not known (a log's cursor). With filtering in the browser, the rows' own count. */
  total: number | null
  /** "6 monitors", from the app's messages. */
  noun: (count: number) => string
  toolbar?: { search?: { label: string; placeholder?: string }; filters?: FilterDef[]; actions?: React.ReactNode }
  selection?: { bulk: BulkAction[]; allMatching?: boolean }
  pagination?: 'pages' | { cursor: { older: string | null; newer: string | null } }
  empty: { noData: Omit<EmptyStateProps, 'kind'> & { kind?: 'no-data' }; noResults?: Partial<EmptyStateProps> }
  error?: { title: string; detail: string } | null
  density?: 'comfortable' | 'compact'
  phone?: 'cards' | 'scroll'
}

/** The most rows a list filtered in the browser may send; past it, the server filters and sends the page. */
export const clientRowLimit = 1000

const isEmpty = (node: React.ReactNode) => node === null || node === undefined || node === '' || node === false

/** A part of an id made from a row's key: letters, digits, - and _ only. */
export const idPart = (value: string) => value.replace(/[^\w-]/g, '_').slice(0, 60)

/** A moment's day in CT, as the address writes days: 2026-11-21. */
const dayOf = (date: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: adminTimeZone, year: 'numeric', month: '2-digit', day: '2-digit' }).format(date)

/** Today and the days before it, in CT. */
function daysBack(days: number, now: number): { from: string; to: string } {
  return { from: dayOf(new Date(now - days * 86_400_000)), to: dayOf(new Date(now)) }
}

/**
 * Every list in every app (the admin UI spec, 4.31), filtered, sorted and
 * paged on the server, or in the browser for a short list the server sends
 * whole: inside one card, the toolbar (search, filters, the count, two
 * actions at most, Columns), the active filters as chips, the table or the
 * state that takes its place, and Pagination.
 *
 * - Its state is the address's (readListParams), so every control is a
 *   link or a GET form that works with no script; with it, the frame moves
 *   between lists in a transition, the old rows dimmed meanwhile.
 * - The head's sortable headers are links that set sort and dir, with
 *   aria-sort on the sorted one. The key column is a row header whose link
 *   covers the row; checkboxes and actions sit above it.
 * - No data yet: the EmptyState in place of the toolbar and the table.
 *   Nothing matches: the toolbar and chips stay, with No results and Clear
 *   filters. The list could not be read: the toolbar stays, with the
 *   error and Try again, never "No results".
 * - Under a 640px table each row is a card, drawn from the same rows by
 *   CSS: one DOM, with explicit table roles so it is still read as a table.
 *
 * Rendered on the server. Its islands: the frame, the row checkboxes and
 * the bulk bar, the Columns menu, the row expander, each Menu's keys,
 * ActionButton, and the rows filtered in the browser.
 */
export async function Table<Row>(props: TableProps<Row>) {
  const view = await viewPref(props.id)
  return <TableBody {...props} view={view} />
}

function TableBody<Row>({
  caption,
  columns: allColumns,
  rows,
  rowKey,
  rowLabel,
  rowHref,
  rowDrawer,
  rowDetails,
  rowActions,
  rowActionsAs = 'menu',
  groups,
  id: givenId,
  list,
  filtering = 'server',
  values,
  total,
  noun,
  toolbar,
  selection,
  pagination,
  empty,
  error = null,
  density = 'comfortable',
  phone = 'cards',
  view,
}: TableProps<Row> & { view: ViewPref }) {
  const { t, locale } = contentText()
  // oxlint-disable-next-line react/purity -- drawn on the server, once per request
  const now = Date.now()
  const id = givenId ?? (caption.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-').replace(/^-|-$/g, '').slice(0, 40) || 'table')
  const defs = toolbar?.filters ?? []

  // The columns the owner chose to see: hideable ones hidden by default unless the view says otherwise.
  const hidden = new Set(view.hidden ?? allColumns.filter((column) => column.hideable && column.hiddenByDefault).map((column) => column.key))
  const keyColumn = allColumns.find((column) => column.rowHeader) ?? allColumns[0]
  const columns = allColumns.filter((column) => column === keyColumn || !column.hideable || !hidden.has(column.key))
  const hideable = allColumns.filter((column) => column.hideable && column !== keyColumn).map((column) => ({ key: column.key, label: column.header, shown: !hidden.has(column.key) }))

  // Filtering in the browser: every row, up to the limit. Past it, the server filters with the same values and sends the page.
  const allRows = groups ? groups.flatMap((group) => group.rows) : rows
  const filterHere = filtering === 'client' && values !== undefined
  const inBrowser = filterHere && allRows.length <= clientRowLimit
  if (filterHere && !inBrowser) {
    console.error(`Table "${id}": ${allRows.length} rows is more than the ${clientRowLimit} a list filtered in the browser may send, so the server filtered it and sent one page.`)
  }
  const groupOf = new Map<Row, string>()
  for (const group of groups ?? []) for (const row of group.rows) groupOf.set(row, group.key)
  const valued = filterHere ? allRows.map((row) => ({ key: rowKey(row), values: values(row), group: groupOf.get(row), row })) : []
  const matched = filterHere ? applyList(valued, list, defs, locale) : []
  const matchedTotal = filterHere ? matched.length : total
  const shownRows: Row[] = filterHere ? matched.slice((list.page - 1) * list.size, list.page * list.size).map((entry) => entry.row) : allRows

  const shape: TableShape = { selectable: Boolean(selection && selection.bulk.length > 0), details: Boolean(rowDetails), actions: Boolean(rowActions), compact: density === 'compact', phone }
  const headColumns: HeadColumn[] = columns.map(({ key, header, short, align, sortable, priority, width }) => ({ key, header, short, align, sortable, priority, width }))
  const span = columnCount(headColumns, shape)
  const pad = cellPad(shape.compact)
  const chips = chipsOf(list, defs, t, locale, now)

  /** The key column's cell: its link covers the row; its second line sits outside the link. */
  const keyCell = (row: Row) => {
    const content = keyColumn.cell(row)
    const key = rowKey(row)
    const second = keyColumn.secondary?.(row)
    const linkClass = 'admin-row-link font-medium text-foreground'
    let link: React.ReactNode = <span className="font-medium text-foreground">{content}</span>
    if (rowDrawer) {
      link = (
        <a href={listHref(list, { open: key, page: list.page })} data-list-link="" data-open-key={key} data-row-link="" className={linkClass}>
          {content}
        </a>
      )
    } else if (rowHref) {
      link = (
        <Link href={rowHref(row)} data-row-link="" className={linkClass}>
          {content}
        </Link>
      )
    }
    return (
      <th key={keyColumn.key} {...roles.rowheader} scope="row" data-card="title" lang={keyColumn.lang?.(row)} className={cn('border-b text-left align-top font-normal wrap-anywhere', pad)}>
        {link}
        {!isEmpty(second) && <span className="mt-0.5 block text-[13px]/[18px] text-muted-foreground wrap-anywhere">{second}</span>}
      </th>
    )
  }

  const bodyCell = (column: Column<Row>, row: Row) => {
    const value = column.cell(row)
    const place = column.card ?? ((column.priority ?? 1) === 1 ? 'meta' : 'none')
    return (
      <td key={column.key} {...roles.cell} data-card={place} data-priority={column.priority ?? 1} lang={column.lang?.(row)} className={cn('border-b align-top break-words', pad, column.align === 'end' ? 'text-right tabular-nums' : 'text-left')}>
        {place === 'meta' && (
          <span aria-hidden="true" data-card-label="" className="hidden text-xs text-muted-foreground">
            {column.short ?? column.header}
          </span>
        )}
        {isEmpty(value) ? <span className="text-subtle-foreground">{column.empty ?? t('ui.none')}</span> : <span data-card-value="">{value}</span>}
      </td>
    )
  }

  const actionsCell = (row: Row) => {
    if (!rowActions) return null
    const items = rowActions(row)
    const label = rowLabel(row)
    let shown: ActionDescriptor[] = []
    let wideHidden: number[] = []
    if (rowActionsAs === 'buttons') {
      // The first two that are not destructive, as labelled buttons from a 960px table; under it every action stays in the Menu.
      const picked = items.flatMap((item, at) => (item.kind === 'link' || (item.kind === 'post' && item.tone !== 'danger') ? [{ item, at }] : [])).slice(0, 2)
      shown = picked.map(({ item }) => item)
      wideHidden = wideHiddenOf(items, new Set(picked.map(({ at }) => at)))
    }
    // One item is drawn by the Menu as a labelled button, which a phone card gives a line of its own.
    const single = items.filter((item) => item.kind !== 'separator').length === 1
    return (
      <td {...roles.cell} data-card="actions" data-single={single ? '' : undefined} className={cn('border-b text-right align-top whitespace-nowrap', shape.compact ? 'px-2 py-1' : 'px-3 py-2')}>
        <div className="relative z-10 inline-flex items-start justify-end gap-1">
          {shown.length > 0 && (
            <div data-labelled-actions="" className="hidden items-start gap-1">
              {shown.map((action) =>
                action.kind === 'post' ? (
                  <ActionButton key={action.label} action={action} variant="ghost" size="sm" subject={label} />
                ) : (
                  <Button key={action.label} variant="ghost" size="sm" icon={action.icon} href={action.href} external={action.external} disabledReason={action.disabledReason}>
                    {action.label}
                  </Button>
                ),
              )}
            </div>
          )}
          <Menu trigger={{ label: t('ui.actionsFor', { name: label }) }} items={items} id={`${id}-${idPart(rowKey(row))}-menu`} subject={label} wideHidden={wideHidden} />
        </div>
      </td>
    )
  }

  /** One row, and its details row under it when it has one: a keyed pair, so rows can be shown, hidden and reordered as a whole. */
  const rowNode = (row: Row) => {
    const key = rowKey(row)
    const label = rowLabel(row)
    const part = `${id}-${idPart(key)}`
    return (
      <Fragment key={key}>
        <tr {...roles.row} data-row-key={key} data-row="" className="admin-row relative transition-control hover:bg-accent">
          {shape.selectable && (
            <td {...roles.cell} data-card="check" className={cn('w-12 border-b align-top', pad)}>
              <RowSelect rowKey={key} label={t('ui.select', { name: label })} id={`${part}-select`} />
            </td>
          )}
          {shape.details && (
            <td {...roles.cell} data-card="expand" className={cn('w-12 border-b align-top', shape.compact ? 'px-2 py-1' : 'px-3 py-2')}>
              <RowExpander controls={`${part}-details`} label={t('ui.table.showDetails', { name: label })} id={`${part}-expand`} />
            </td>
          )}
          {columns.map((column) => (column === keyColumn ? keyCell(row) : bodyCell(column, row)))}
          {actionsCell(row)}
        </tr>
        {rowDetails && (
          <tr {...roles.row} id={`${part}-details`} hidden data-details-row="">
            <td {...roles.cell} colSpan={span} className={cn('border-b bg-background/40', pad)}>
              {rowDetails(row)}
            </td>
          </tr>
        )}
      </Fragment>
    )
  }

  const abbreviations = columns.filter((column) => column.short).map((column) => t('ui.table.abbr', { short: column.short ?? '', long: column.header }))
  const captionNode = (
    <caption className="sr-only">
      {caption}
      {abbreviations.length > 0 && `. ${abbreviations.join(' ')}`}
    </caption>
  )
  const tableClass = cn('admin-table w-full border-separate border-spacing-0 text-sm', shape.compact && 'admin-table-compact')
  const head = <TableHeadView columns={headColumns} list={list} shape={shape} t={t} />

  const body = inBrowser ? (
    <ClientRows
      defs={defs}
      columns={headColumns}
      shape={shape}
      rows={valued.map((entry) => ({ key: entry.key, values: entry.values, group: entry.group, node: rowNode(entry.row) }))}
      groups={(groups ?? []).map((group) => ({ key: group.key, label: group.label }))}
      nouns={Array.from({ length: allRows.length + 1 }, (_, count) => noun(count))}
      noResults={{ title: empty.noResults?.title ?? t('ui.table.noResults'), body: empty.noResults?.body }}
      caption={captionNode}
      tableClass={tableClass}
      pages={pagination === 'pages'}
    />
  ) : (
    <div data-table-scroll="" className={cn(phone === 'scroll' && 'overflow-x-auto')}>
      <table {...roles.table} data-phone={phone} className={tableClass}>
        {captionNode}
        {head}
        {groups ? (
          groups
            .map((group) => ({ ...group, shown: group.rows.filter((row) => shownRows.includes(row)) }))
            .filter((group) => group.shown.length > 0)
            .map((group) => (
              <tbody key={group.key} {...roles.rowgroup} data-group={group.key}>
                <GroupHeadingView label={group.label} count={noun(group.count ?? group.shown.length)} span={span} compact={shape.compact} />
                {group.shown.map((row) => rowNode(row))}
              </tbody>
            ))
        ) : (
          <tbody {...roles.rowgroup}>{shownRows.map((row) => rowNode(row))}</tbody>
        )}
      </table>
    </div>
  )

  const filtersId = `${id}-filters`
  const activeFilters = Object.values(list.filters).filter((chosen) => chosen.length > 0).length
  const countText = matchedTotal === null ? '' : noun(matchedTotal)
  const toolbarNode = (
    // A search landmark named by the table, around the toolbar's GET form; the bulk bar takes its place while rows are ticked.
    <search aria-label={caption} data-table-toolbar="">
    <form method="get" action={list.path} data-list-toolbar="" className="flex flex-wrap items-center gap-3 border-b px-4 py-3">
      {keptFields(list, ['q', 'from', 'to', ...defs.map((def) => def.key)]).map((field, at) => (
        <input key={`${field.name}-${at}`} type="hidden" name={field.name} value={field.value} />
      ))}
      {toolbar?.search && (
        <div className="w-full @min-[40rem]/table:w-[clamp(15rem,40%,22.5rem)]">
          <label htmlFor={`${id}-q`} className="sr-only">
            {toolbar.search.label}
          </label>
          <div className={controlBox({})}>
            <Icon name="search" className="ml-3 text-muted-foreground" />
            <input id={`${id}-q`} type="search" name="q" defaultValue={list.q} placeholder={toolbar.search.placeholder ?? toolbar.search.label} autoComplete="off" spellCheck={false} enterKeyHint="search" className={cn(innerInput, 'pl-2')} />
          </div>
        </div>
      )}
      {defs.length > 0 && <FilterToggle controls={filtersId} count={activeFilters} />}
      {defs.length > 0 && (
        <div id={filtersId} data-filters="" className="flex flex-wrap items-center gap-2">
          {defs.map((def) => (
            <FilterControl key={def.key} def={def} list={list} tableId={id} t={t} now={now} />
          ))}
          <button type="submit" data-apply="" className={cn('admin-apply', buttonVariants({ variant: 'secondary', size: 'sm' }))}>
            {t('ui.apply')}
          </button>
        </div>
      )}
      <div className="ml-auto flex flex-wrap items-center justify-end gap-2">
        <FrameCount text={countText} />
        {toolbar?.actions}
        {givenId && hideable.length > 0 && <ColumnsMenu tableId={id} columns={hideable} />}
      </div>
    </form>
    </search>
  )
  const chipsNode = inBrowser ? null : <ChipsView chips={chips} list={list} t={t} />

  let content: React.ReactNode
  if (error) {
    content = (
      <>
        {toolbar && toolbarNode}
        <EmptyState
          kind="error"
          title={error.title}
          body={error.detail}
          action={
            <a href={listHref(list, { open: list.open, page: list.page })} data-list-link="" className={buttonVariants({ variant: 'secondary' })}>
              <Icon name="refresh-cw" />
              {t('ui.table.tryAgain')}
            </a>
          }
        />
      </>
    )
  } else if (allRows.length === 0 && !isFiltered(list)) {
    // Nothing yet: nothing to search either, so the toolbar goes too, and the page header's Add stays the way forward.
    content = <EmptyState {...empty.noData} kind="no-data" />
  } else if (!inBrowser && shownRows.length === 0) {
    content = (
      <>
        {toolbar && toolbarNode}
        {chipsNode}
        <EmptyState kind="no-results" title={t('ui.table.noResults')} {...empty.noResults} filters={chips} clearHref={listHref(list, { clear: true })} />
      </>
    )
  } else {
    const footer =
      inBrowser || pagination === undefined ? null : (
        <div className="border-t">{pagination === 'pages' ? <Pagination list={list} total={matchedTotal ?? shownRows.length} /> : <Pagination list={list} cursor={pagination.cursor} />}</div>
      )
    content = (
      <>
        {shape.selectable && selection && <BulkBar actions={selection.bulk} allMatching={selection.allMatching} />}
        {toolbar && toolbarNode}
        {chipsNode}
        <FrameAlert />
        {body}
        {footer}
      </>
    )
  }

  return (
    <TableFrame
      id={id}
      caption={caption}
      list={list}
      pageKeys={shownRows.map((row) => rowKey(row))}
      total={matchedTotal}
      client={inBrowser ? { defs, sorts: columns.filter((column) => column.sortable).map((column) => column.key) } : undefined}
    >
      {content}
    </TableFrame>
  )
}

/**
 * Which of a row's menu items a 960px table hides, since they show there
 * as buttons: those, and any separator left leading, trailing or doubled.
 */
export function wideHiddenOf(items: readonly MenuItem[], asButtons: ReadonlySet<number>): number[] {
  const hidden = new Set(asButtons)
  let last: MenuItem | null = null
  for (const [at, item] of items.entries()) {
    if (hidden.has(at)) continue
    if (item.kind === 'separator' && (last === null || last.kind === 'separator')) hidden.add(at)
    else last = item
  }
  for (let at = items.length - 1; at >= 0; at--) {
    if (hidden.has(at)) continue
    if (items[at].kind === 'separator') hidden.add(at)
    else break
  }
  return [...hidden].toSorted((a, b) => a - b)
}

/** One filter of the toolbar, in the same GET form as the search. */
function FilterControl({ def, list, tableId, t, now }: { def: FilterDef; list: ListState; tableId: string; t: AdminText; now: number }) {
  const current = Object.hasOwn(list.filters, def.key) ? list.filters[def.key] : []
  const controlId = `${tableId}-filter-${idPart(def.key)}`
  if (def.type === 'boolean') {
    return <Checkbox name={def.key} value="yes" label={def.label} defaultChecked={current.length > 0} className="min-h-10 justify-center pointer-coarse:min-h-11" />
  }
  if (def.type === 'date-range') {
    const presets = [
      { label: t('ui.table.last24Hours'), ...daysBack(1, now) },
      { label: t('ui.table.last7Days'), ...daysBack(7, now) },
      { label: t('ui.table.last30Days'), ...daysBack(30, now) },
    ]
    return (
      <fieldset className="flex flex-wrap items-center gap-2">
        <legend className="sr-only">{def.label}</legend>
        {(['from', 'to'] as const).map((name, at) => (
          <div key={name} className={cn(controlBox({}), 'w-auto')}>
            <label htmlFor={`${controlId}-${name}`} className="shrink-0 pl-3 text-muted-foreground">
              {name === 'from' ? t('ui.table.from') : t('ui.table.to')}
            </label>
            <input id={`${controlId}-${name}`} type="date" name={name} defaultValue={current[at] ?? ''} aria-describedby={`${controlId}-zone`} className={cn(innerInput, 'w-[11rem] pl-1.5')} />
            <span id={name === 'to' ? `${controlId}-zone` : undefined} className="shrink-0 pr-3 text-xs text-muted-foreground">
              CT
            </span>
          </div>
        ))}
        <span className="flex flex-wrap gap-1.5">
          {presets.map((preset) => (
            <a key={preset.label} href={listHref(list, { filters: { [def.key]: [preset.from, preset.to] } })} data-list-link="" className={chipLink}>
              {preset.label}
            </a>
          ))}
        </span>
      </fieldset>
    )
  }
  if (def.type === 'combobox') {
    return (
      <div data-filter-combobox="" className="w-full min-w-[12rem] @min-[40rem]/table:w-64">
        <label htmlFor={controlId} className="sr-only">
          {def.label}
        </label>
        <Combobox id={controlId} name={def.key} multiple options={def.options ?? []} searchRoute={def.searchRoute} value={current} placeholder={def.label} />
      </div>
    )
  }
  if (def.type === 'multi') {
    const choicesId = `${controlId}-choices`
    return (
      <div className="relative">
        <button type="button" popoverTarget={choicesId} aria-controls={choicesId} className={cn(controlBox({}), 'w-auto cursor-pointer gap-2 px-3 text-left text-foreground')}>
          <span className="text-muted-foreground">{def.label}</span>
          <span>{current.length === 0 ? t('ui.table.all') : t('ui.table.chosen', { count: current.length })}</span>
          <Icon name="chevron-down" className="text-muted-foreground" />
        </button>
        <div
          id={choicesId}
          popover="auto"
          data-admin-menu=""
          data-placement="bottom-end"
          data-filter-choices=""
          className="m-0 w-max min-w-[200px] max-w-[min(320px,calc(100vw-2rem))] rounded-2xl border bg-popover p-3 text-popover-foreground shadow-raised"
        >
          <fieldset className="flex flex-col gap-2">
            <legend className="mb-1 text-sm font-semibold">{def.label}</legend>
            {(def.options ?? []).map((option) => (
              <Checkbox key={option.value} name={def.key} value={option.value} label={option.label} defaultChecked={current.includes(option.value)} />
            ))}
          </fieldset>
          <button type="submit" className={cn(buttonVariants({ variant: 'primary', size: 'sm' }), 'mt-3 w-full')}>
            {t('ui.apply')}
          </button>
        </div>
      </div>
    )
  }
  return (
    <div className={cn(controlBox({}), 'w-full @min-[40rem]/table:w-auto')}>
      <label htmlFor={controlId} className="shrink-0 pl-3 whitespace-nowrap text-muted-foreground">
        {def.label}
      </label>
      <select id={controlId} name={def.key} defaultValue={current[0] ?? ''} className={cn(innerSelect, 'pl-1.5')}>
        <option value="">{t('ui.table.all')}</option>
        <FilterOptions def={def} />
      </select>
      <Icon name="chevron-down" className="pointer-events-none absolute right-3 text-muted-foreground" />
    </div>
  )
}

/** A select filter's options, in their groups when they have them. */
function FilterOptions({ def }: { def: FilterDef }) {
  const options = def.options ?? []
  const groups = [...new Set(options.flatMap((option) => (option.group ? [option.group] : [])))]
  return (
    <>
      {options
        .filter((option) => !option.group)
        .map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      {groups.map((group) => (
        <optgroup key={group} label={group}>
          {options
            .filter((option) => option.group === group)
            .map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
        </optgroup>
      ))}
    </>
  )
}
