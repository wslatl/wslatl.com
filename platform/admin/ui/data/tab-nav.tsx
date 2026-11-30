import Link from 'next/link'
import { cn } from '../../../lib/cn'
import { CountBadge, type CountBadgeProps } from '../badge'

export type TabNavProps = {
  /** The nav's name: "Settings sections". */
  label: string
  items: { href: string; label: string; current: boolean; badge?: Omit<CountBadgeProps, 'className'> }[]
  className?: string
}

/**
 * Tabs between pages (the admin UI spec, 4.37): Settings' Email, Alerts,
 * Security. Links, the current one with aria-current="page", in Text with
 * a 2px link-blue underline, the others in Secondary; 44px tall. One row
 * that scrolls sideways with faded edges when it does not fit, as in
 * German, and never wraps into a second row. It sits in a PageHeader's
 * tabs. Rendered on the server.
 */
export function TabNav({ label, items, className }: TabNavProps) {
  return (
    <nav aria-label={label} className={cn('admin-fade-x -mb-px overflow-x-auto', className)}>
      <ul className="flex w-max min-w-full gap-1">
        {items.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              aria-current={item.current ? 'page' : undefined}
              className={cn(
                'inline-flex min-h-11 items-center gap-2 border-b-2 px-3 text-sm font-medium whitespace-nowrap transition-control focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
                item.current ? 'border-link text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              {item.label}
              {item.badge && <CountBadge {...item.badge} />}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  )
}
