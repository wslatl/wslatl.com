import { Logo } from './logo'
import { cn } from '../lib/cn'
import type { NavItem } from './site-header'

export interface StaticHeaderProps {
  /** Where the mark leads. */
  homeHref: string
  /** The mark link's accessible name, for example "WSLATL, home". */
  homeLabel: string
  /** The app's name beside the mark, as SiteHeader shows it. */
  appName?: string
  /** A few page links, in a row from 40rem up. Left out below that: the mark leads home. */
  nav: Pick<NavItem, 'label' | 'href'>[]
  /** The nav's accessible name. */
  navLabel: string
  className?: string
}

/**
 * The header with no script at all: the mark, the app's name and a row of
 * links, drawn on the server. For app/global-not-found.tsx only. Next adds
 * the client code of that file to the first load of every route in the app,
 * so a header with the menu, the language picker and the theme toggle (all
 * client islands) would make every page of the app heavier, and so would
 * next/link (about 30 kB): its links are plain <a>. This one adds nothing.
 * Everywhere else, use SiteHeader.
 */
export function StaticHeader({ homeHref, homeLabel, appName, nav, navLabel, className }: StaticHeaderProps) {
  return (
    <header data-site-header="" className={cn('site-header sticky top-0 z-50 border-b bg-background print:hidden', className)}>
      <div className="shell flex h-16 items-center gap-3 lg:gap-6">
        <a href={homeHref} className={cn('-m-1 flex shrink-0 items-center rounded-md p-1', appName && 'gap-3')} aria-label={homeLabel}>
          <Logo />
          {appName && <span className="border-l py-1 pl-3 text-sm font-semibold text-foreground">{appName}</span>}
        </a>
        <nav aria-label={navLabel} className="ml-auto hidden sm:block">
          <ul className="flex items-center">
            {nav.map((link) => (
              <li key={link.href}>
                <a href={link.href} className="inline-flex items-center rounded-md px-2.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground">
                  {link.label}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </div>
    </header>
  )
}
