'use client'

import { Fragment, useEffect, useMemo, useState } from 'react'
import { cn } from '../../../lib/cn'
import { useAdminText } from '../../components/admin-text'
import { EmptyStateView } from '../empty-state-view'
import { applyList, listHref, type FilterDef, type ListRow } from './list'
import { PaginationView } from './pagination-view'
import { useTableFrame } from './table-frame'
import { ChipsView, GroupHeadingView, TableHeadView, chipsOf, columnCount, roles, type HeadColumn, type TableShape } from './table-view'

/** A row the server drew, with what the browser filters it by. */
export type ClientRow = ListRow & { node: React.ReactNode }

export type ClientRowsProps = {
  defs: readonly FilterDef[]
  columns: readonly HeadColumn[]
  shape: TableShape
  /** Every row, as the server drew it, in its own order. */
  rows: readonly ClientRow[]
  /** The groups' order and headings, when rows sit under them. */
  groups: readonly { key: string; label: string }[]
  /** The app's "6 monitors" for every count from 0 to the number of rows, so a count is said in its own words in every language. */
  nouns: readonly string[]
  noResults: { title: string; body?: React.ReactNode }
  caption: React.ReactNode
  tableClass: string
  /** Paged, with Pagination under the rows. */
  pages: boolean
}

/**
 * A list the server sends whole, filtered in the browser (the admin UI
 * spec, 4.31): at most 1,000 rows whose source is slow to read, such as a
 * knowledge base's guides. The server drew every row and handed them here
 * with their values; this shows the ones that match the search and the
 * filters, in the chosen order, a page at a time, on every key press and
 * with no request. Search matches as Combobox does. The state still lives
 * in the address, written with replaceState by the table's frame, and the
 * server's first render applies the same state, so nothing jumps as the
 * script starts.
 */
export function ClientRows({ defs, columns, shape, rows, groups, nouns, noResults, caption, tableClass, pages }: ClientRowsProps) {
  const { t, locale } = useAdminText()
  const frame = useTableFrame()
  const [now] = useState(() => Date.now())
  const list = frame?.list
  const matched = useMemo(() => (list ? applyList(rows, list, defs, locale) : [...rows]), [rows, list, defs, locale])
  const size = list?.size ?? 25
  const start = list ? (Math.max(1, list.page) - 1) * size : 0
  const shown = pages ? matched.slice(start, start + size) : matched
  const count = nouns[matched.length] ?? String(matched.length)
  const keys = shown.map((row) => row.key)
  const report = frame?.report
  const keyText = keys.join('\n')
  useEffect(() => {
    report?.({ count, pageKeys: keyText === '' ? [] : keyText.split('\n'), total: matched.length })
  }, [report, count, keyText, matched.length])

  if (!list) return null
  const chips = chipsOf(list, defs, t, locale, now)
  const span = columnCount(columns, shape)
  const inGroup = (key: string) => matched.filter((row) => row.group === key).length
  return (
    <>
      <ChipsView chips={chips} list={list} t={t} />
      {matched.length === 0 ? (
        <EmptyStateView kind="no-results" title={noResults.title} body={noResults.body} filters={chips} clearHref={listHref(list, { clear: true })} t={t} />
      ) : (
        <div data-table-scroll="" className={cn(shape.phone === 'scroll' && 'overflow-x-auto')}>
          <table {...roles.table} data-phone={shape.phone} className={tableClass}>
            {caption}
            <TableHeadView columns={columns} list={list} shape={shape} t={t} />
            {groups.length > 0 ? (
              groups.map((group) => {
                const here = shown.filter((row) => row.group === group.key)
                if (here.length === 0) return null
                return (
                  <tbody key={group.key} {...roles.rowgroup} data-group={group.key}>
                    <GroupHeadingView label={group.label} count={nouns[inGroup(group.key)] ?? String(inGroup(group.key))} span={span} compact={shape.compact} />
                    {here.map((row) => (
                      <Fragment key={row.key}>{row.node}</Fragment>
                    ))}
                  </tbody>
                )
              })
            ) : (
              <tbody {...roles.rowgroup}>
                {shown.map((row) => (
                  <Fragment key={row.key}>{row.node}</Fragment>
                ))}
              </tbody>
            )}
          </table>
        </div>
      )}
      {pages && matched.length > 0 && (
        <div className="border-t">
          <PaginationView list={list} total={matched.length} t={t} locale={locale} />
        </div>
      )}
    </>
  )
}
