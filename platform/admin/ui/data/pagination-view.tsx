import { cn } from '../../../lib/cn'
import type { AdminText } from '../../text'
import { controlBox, innerSelect } from '../control'
import { Icon } from '../icon'
import { keptFields, listHref, pageCount, type ListState } from './list'

export type PaginationProps =
  | { list: ListState; total: number; sizes?: readonly number[]; className?: string }
  | { list: ListState; cursor: { older: string | null; newer: string | null }; className?: string }

/** The pages to show: the first, the last, the current one and its neighbours, with a gap between, and never a gap of one page. */
export function pagesToShow(current: number, last: number): (number | 'gap')[] {
  const wanted = [...new Set([1, last, current - 1, current, current + 1])].filter((page) => page >= 1 && page <= last).toSorted((a, b) => a - b)
  const out: (number | 'gap')[] = []
  let before = 0
  for (const page of wanted) {
    if (page - before === 2) out.push(before + 1)
    else if (page - before > 2) out.push('gap')
    out.push(page)
    before = page
  }
  return out
}

const step = 'inline-flex min-h-8 min-w-8 items-center justify-center gap-1 rounded-md px-2 text-sm font-medium tabular-nums transition-control pointer-coarse:min-h-11 pointer-coarse:min-w-11'
const linked = cn(step, 'text-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring')
const plain = cn(step, 'text-disabled-foreground')

/**
 * Pagination as words and links (the admin UI spec, 4.32), in the
 * language the caller hands: the server's for a page, the browser's for a
 * list filtered in the browser. Every control is a link that keeps the
 * rest of the list's state; at the ends Previous and Next are plain text.
 */
export function PaginationView(props: PaginationProps & { t: AdminText; locale: string; formId?: string }) {
  const { t, locale, list, className } = props
  const number = (value: number) => new Intl.NumberFormat(locale).format(value)
  if ('cursor' in props) {
    const { older, newer } = props.cursor
    return (
      <nav aria-label={t('ui.pagination.label')} className={cn('flex items-center justify-end gap-2 px-4 py-3', className)}>
        {newer !== null ? (
          <a href={listHref(list, { cursor: newer })} data-list-link="" className={linked}>
            <Icon name="chevron-left" />
            {t('ui.pagination.newer')}
          </a>
        ) : (
          <span className={plain}>
            <Icon name="chevron-left" />
            {t('ui.pagination.newer')}
          </span>
        )}
        {older !== null ? (
          <a href={listHref(list, { cursor: older })} data-list-link="" className={linked}>
            {t('ui.pagination.older')}
            <Icon name="chevron-right" />
          </a>
        ) : (
          <span className={plain}>
            {t('ui.pagination.older')}
            <Icon name="chevron-right" />
          </span>
        )}
      </nav>
    )
  }
  const { total } = props
  const sizes = props.sizes ?? list.sizes
  const pages = pageCount(total, list.size)
  const page = Math.min(list.page, pages)
  const from = total === 0 ? 0 : (page - 1) * list.size + 1
  const to = Math.min(total, page * list.size)
  const href = (at: number) => listHref(list, { page: at })
  const previous = page > 1 ? href(page - 1) : null
  const next = page < pages ? href(page + 1) : null
  const sizeId = `${props.formId ?? 'pagination'}-size`
  return (
    <nav aria-label={t('ui.pagination.label')} className={cn('@container/pagination flex flex-wrap items-center justify-between gap-x-4 gap-y-3 px-4 py-3', className)}>
      <p className="hidden text-sm text-muted-foreground tabular-nums @min-[40rem]/pagination:block">{t('ui.pagination.range', { from: number(from), to: number(to), total: number(total) })}</p>
      <div className="flex flex-1 flex-wrap items-center justify-between gap-x-4 gap-y-3 @min-[40rem]/pagination:flex-none @min-[40rem]/pagination:justify-end">
        <ul className="flex flex-1 items-center justify-between gap-1 @min-[40rem]/pagination:flex-none">
          <li>
            {previous ? (
              <a href={previous} data-list-link="" rel="prev" className={linked}>
                <Icon name="chevron-left" />
                {t('ui.pagination.previous')}
              </a>
            ) : (
              <span className={plain}>
                <Icon name="chevron-left" />
                {t('ui.pagination.previous')}
              </span>
            )}
          </li>
          {pagesToShow(page, pages).map((at, index) => (
            <li key={at === 'gap' ? `gap-${index}` : at} className="hidden @min-[40rem]/pagination:block">
              {at === 'gap' ? (
                <span aria-hidden="true" className={cn(step, 'text-subtle-foreground')}>
                  ...
                </span>
              ) : at === page ? (
                <span aria-current="page" className={cn(step, 'bg-selected text-foreground')}>
                  <span className="sr-only">{t('ui.pagination.goTo', { page: number(at) })}</span>
                  <span aria-hidden="true">{number(at)}</span>
                </span>
              ) : (
                <a href={href(at)} data-list-link="" aria-label={t('ui.pagination.goTo', { page: number(at) })} className={linked}>
                  {number(at)}
                </a>
              )}
            </li>
          ))}
          <li className="text-sm text-muted-foreground tabular-nums @min-[40rem]/pagination:hidden">{t('ui.pagination.page', { page: number(page), pages: number(pages) })}</li>
          <li>
            {next ? (
              <a href={next} data-list-link="" rel="next" className={linked}>
                {t('ui.pagination.next')}
                <Icon name="chevron-right" />
              </a>
            ) : (
              <span className={plain}>
                {t('ui.pagination.next')}
                <Icon name="chevron-right" />
              </span>
            )}
          </li>
        </ul>
        {sizes.length > 1 && total > sizes[0] && (
          // Its own GET form: a pointer's choice goes at once in a table's frame, the keyboard's on Enter or as it is left, and Apply before the script runs.
          <form method="get" action={list.path} data-list-toolbar="" className="hidden items-center gap-2 @min-[40rem]/pagination:flex">
            {keptFields(list, ['size']).map((field, at) => (
              <input key={`${field.name}-${at}`} type="hidden" name={field.name} value={field.value} />
            ))}
            <label htmlFor={sizeId} className="text-sm text-muted-foreground">
              {t('ui.pagination.size')}
            </label>
            <div className={cn(controlBox({}), 'min-h-8 w-auto pointer-coarse:min-h-11')}>
              <select id={sizeId} name="size" defaultValue={String(list.size)} className={cn(innerSelect, 'min-h-8 py-1 pr-8 tabular-nums pointer-coarse:min-h-11')}>
                {sizes.map((size) => (
                  <option key={size} value={size}>
                    {number(size)}
                  </option>
                ))}
              </select>
              <Icon name="chevron-down" className="pointer-events-none absolute right-2.5 text-muted-foreground" />
            </div>
            <button type="submit" data-apply="" className="admin-apply inline-flex min-h-8 items-center rounded-md border border-input bg-field px-3 text-[13px]/[18px] font-semibold text-foreground hover:bg-accent pointer-coarse:min-h-11">
              {t('ui.apply')}
            </button>
          </form>
        )}
      </div>
    </nav>
  )
}
