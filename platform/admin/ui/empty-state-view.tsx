import Link from 'next/link'
import { cn } from '../../lib/cn'
import type { IconName } from '../icons'
import type { AdminText } from '../text'
import { Icon } from './icon'

export type EmptyStateKind = 'no-data' | 'no-results' | 'error' | 'done' | 'not-found' | 'no-access'

export type EmptyStateProps = {
  /**
   * no-data: first use, what will be here and how to start. no-results: a
   * search or filter found nothing. error: the data could not be read,
   * never made to look like no data. done: nothing needs doing.
   * not-found and no-access: the page's own panels.
   */
  kind: EmptyStateKind
  title: string
  body?: React.ReactNode
  /** Another icon than the kind's own. */
  icon?: IconName
  /** One primary action: "Add monitor", "Try again". */
  action?: React.ReactNode
  /** A link: "Read about monitors". */
  secondary?: React.ReactNode
  /** no-results: the filters in use, each with the address that removes it. */
  filters?: { label: string; removeHref: string }[]
  /** no-results: the address with every filter removed, for "Clear filters". */
  clearHref?: string
  /** page: 64px of room around it, section: 40px, inline: 24px. */
  size?: 'page' | 'section' | 'inline'
  headingLevel?: 2 | 3
  className?: string
}

const kinds: Record<EmptyStateKind, { icon: IconName; circle: string }> = {
  'no-data': { icon: 'inbox', circle: 'bg-muted text-muted-foreground' },
  'no-results': { icon: 'search', circle: 'bg-muted text-muted-foreground' },
  error: { icon: 'circle-alert', circle: 'bg-danger/12 text-danger' },
  done: { icon: 'circle-check', circle: 'bg-success/12 text-success' },
  'not-found': { icon: 'circle-help', circle: 'bg-muted text-muted-foreground' },
  'no-access': { icon: 'lock', circle: 'bg-muted text-muted-foreground' },
}

const sizes = { page: 'py-16', section: 'py-10', inline: 'py-6' } as const

/**
 * The look of EmptyState, with its words handed in, so the server's
 * EmptyState and a list filtered in the browser draw the same thing.
 *
 * What a list or a part of a page shows when it has nothing to show (the
 * admin UI spec, 4.29): a centred column, at most 440px, with the kind's
 * icon in a 48px circle, a heading, a sentence and a way forward. It takes
 * the place of a table and its headers whole, so a screen reader never
 * walks an empty table. An error has its own words, tone and "Try again",
 * so it never looks like there is simply nothing.
 */
export function EmptyStateView({ kind, title, body, icon, action, secondary, filters = [], clearHref, size = 'section', headingLevel = 2, className, t }: EmptyStateProps & { t: AdminText }) {
  const look = kinds[kind] ?? kinds['no-data']
  const Heading = headingLevel === 3 ? 'h3' : 'h2'
  const clear =
    kind === 'no-results' && clearHref !== undefined ? (
      <Link href={clearHref} className="text-sm font-medium text-link underline decoration-link/50 underline-offset-2 hover:decoration-current">
        {t('ui.clearFilters')}
      </Link>
    ) : null
  return (
    <div data-kind={kind} className={cn('mx-auto flex w-full max-w-[440px] flex-col items-center px-4 text-center', sizes[size], className)}>
      <span aria-hidden="true" className={cn('grid size-12 place-items-center rounded-full', look.circle)}>
        <Icon name={icon ?? look.icon} className="size-6" />
      </span>
      <Heading className="mt-4 text-base font-semibold text-balance">{title}</Heading>
      {body && <div className="mt-1 text-sm text-pretty text-muted-foreground">{body}</div>}
      {kind === 'no-results' && filters.length > 0 && (
        <ul aria-label={t('ui.activeFilters')} className="mt-4 flex flex-wrap justify-center gap-2">
          {filters.map((filter) => (
            <li key={`${filter.label} ${filter.removeHref}`}>
              <Link
                href={filter.removeHref}
                aria-label={t('ui.removeFilter', { label: filter.label })}
                className="inline-flex max-w-full items-center gap-1 rounded-full border border-input px-2.5 py-1 text-xs font-medium wrap-anywhere text-foreground transition-control hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-coarse:py-2"
              >
                {filter.label}
                <Icon name="x" className="size-3.5" />
              </Link>
            </li>
          ))}
        </ul>
      )}
      {(action || clear || secondary) && (
        <div className="mt-4 flex flex-wrap items-center justify-center gap-x-4 gap-y-2">
          {action}
          {clear}
          {secondary}
        </div>
      )}
    </div>
  )
}
