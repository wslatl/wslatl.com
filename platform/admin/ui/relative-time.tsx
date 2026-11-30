import { cn } from '../../lib/cn'
import { contentText } from '../server/page-language'
import { exactTime, longTime, relativeTime, shortTime } from './format'
import { LiveTime } from './live-time'

export type RelativeTimeProps = {
  /** The moment, as an ISO time in UTC. */
  value: string
  /** relative ("3 hours ago", the default) for how fresh something is; short or long for a record, whose time is its content. */
  form?: 'relative' | 'short' | 'long'
  /** Keeps a relative time true while the page is open, as on the Overview. */
  live?: boolean
  /** Reachable with Tab, so the exact time shows on focus. Leave it off inside a table row that already has a link. */
  focusable?: boolean
  className?: string
}

/**
 * A time as the admin says it (the admin UI spec, 4.35, and 2.10): in the
 * page's language, in US Central time, labelled CT. A <time> with the
 * exact moment for machines; the exact time with its seconds in a tooltip
 * on hover and focus, hidden from screen readers; and for screen readers
 * the whole time in words after the visible text, "3 hours ago, November
 * 20, 2026 at 4:00 AM Central Time", never in a title attribute. Drawn on
 * the server when the page is asked for, so "3 minutes ago" is true when
 * it arrives. A value that is not a time says "No data".
 */
export function RelativeTime({ value, form = 'relative', live = false, focusable = true, className }: RelativeTimeProps) {
  const { locale, t } = contentText()
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return <span className={cn('text-subtle-foreground', className)}>{t('ui.noData')}</span>
  // A server component draws once per request: the moment it draws is the "now" the page means.
  // oxlint-disable-next-line react/purity -- rendered on the server, once per request, never again in the browser
  const now = Date.now()
  const iso = date.toISOString()
  const spoken = t('ui.time.spoken', { at: date })
  const shown = form === 'relative' ? relativeTime(date, now, locale) : form === 'short' ? shortTime(date, now, locale) : longTime(date, locale)
  return (
    <span className={cn('admin-tip-host relative inline-flex', className)}>
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- the exact time shows on focus, so a keyboard reaches it as a mouse does (WCAG 1.4.13) */}
      <time dateTime={iso} tabIndex={focusable ? 0 : undefined} className="tabular-nums focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
        {form === 'relative' ? (
          <>
            {live ? <LiveTime iso={iso} serverNow={now} text={shown} locale={locale} /> : shown}
            <span className="sr-only">, {spoken}</span>
          </>
        ) : (
          <>
            <span aria-hidden="true">{shown}</span>
            <span className="sr-only">{spoken}</span>
          </>
        )}
      </time>
      <span aria-hidden="true" className="admin-tip">
        <span className="block rounded-md border bg-popover px-2 py-1 text-xs text-popover-foreground tabular-nums shadow-raised">{exactTime(date, locale)}</span>
      </span>
    </span>
  )
}
