import Link from 'next/link'
import { ArrowUpRight, LayoutGrid, Menu, X } from 'lucide-react'
import { Button } from './button'
import { ghostIconButtonClass } from './button-styles'
import { HeaderBehavior, MOBILE_MENU_ID, MobileFooterWithClose } from './header-behavior'
import { isCurrentPath } from './header-path'
import { Logo } from './logo'
import { SiteLink, isExternal } from './site-link'
import { cn } from '../lib/cn'
import { stripLocale } from '../i18n/config'
import { LanguagePicker, type LanguagePickerProps } from '../i18n/language-picker'
import { ThemeToggle } from '../theme/theme-toggle'

export interface NavItem {
  label: string
  href: string
  /** Treat as off-site although it is not an absolute URL (a short link such as /discord). */
  external?: boolean
  /** Only in the desktop bar from 72rem up. */
  wideOnly?: boolean
  /** Only in the mobile menu, as one more row of its list. Left out of the desktop bar. */
  mobileOnly?: boolean
}

export interface AppLink {
  label: string
  /** The app's address. Another app's is absolute. */
  href: string
  /** True for the app the visitor is in. */
  current?: boolean
}

export interface SiteHeaderProps {
  /** Where the mark leads. */
  homeHref: string
  /** The mark link's accessible name, for example "WSLATL, home". */
  homeLabel: string
  /** The app's name beside the mark, after a thin divider. Left out on the main website, where the mark stands alone. */
  appName?: string
  /** The page links, in the bar on large screens and in the menu on small ones. */
  nav: NavItem[]
  /** The nav's accessible name. */
  navLabel: string
  /** What a screen reader hears after a link that opens a new tab. */
  newTabLabel: string
  /** The accessible name of the button that opens the menu on small screens. */
  openMenuLabel: string
  /** Everything on the right of the bar: login, language, buttons. They sit before the menu button. */
  actions?: React.ReactNode
  /**
   * Below the links in the mobile menu: a call to action, a language list.
   * A function gets the menu's close callback, for a link or button that
   * should close the menu when tapped. It needs a client component to pass
   * one, since a server component cannot hand a function to the header.
   */
  mobileFooter?: React.ReactNode | ((close: () => void) => React.ReactNode)
  /** The small app switcher (Website, Guides, Status). Addresses come from the app. */
  switcher?: { label: string; apps: AppLink[] }
  /** Path segments that are a language and not a page (`['es', 'fr']`), ignored when marking the current page. */
  localePrefixes?: string[]
  /** The current path, when the app knows better than the router (a 404 rendered without the visitor's URL). */
  currentPath?: string
  /**
   * The language picker (../i18n/language-picker.tsx): in the bar from 40rem
   * up, before `actions`, and at the end of the mobile menu below that, so
   * every page has it in one of the two. Leave out for an app in one
   * language.
   */
  languages?: Omit<LanguagePickerProps, 'variant' | 'className'>
  /**
   * The theme toggle's accessible name, such as "Switch theme" (platform.theme.switch).
   * Given, the bar has the toggle beside the language picker; leave out for
   * an app that has no light theme. The page's <ThemeScript /> goes with it.
   */
  themeLabel?: string
}

/** A link that can be the current page: on this site, and not an anchor within a page. */
function canBeCurrent(item: NavItem) {
  return !isExternal(item.href, item.external) && !item.href.includes('#')
}

/**
 * The header: the mark (alone on the main website; on the smaller apps a
 * divider and the app's name follow it), the page links,
 * the app switcher, and whatever the app puts on the right. Below 64rem the
 * links move into a menu.
 *
 * It is a server component: all the markup and its class names are made on
 * the server, so none of what makes them (class merging, button variants,
 * icons) reaches the browser. The one script it needs is HeaderBehavior,
 * which renders nothing: it marks the current page, closes the menu after a
 * navigation and handles Escape and blur in the switcher. With no script
 * the menu still opens and closes natively and every link works; only the
 * current-page mark waits for it, unless the app gives `currentPath`.
 */
export function SiteHeader({
  homeHref,
  homeLabel,
  appName,
  nav,
  navLabel,
  newTabLabel,
  openMenuLabel,
  actions,
  mobileFooter,
  switcher,
  localePrefixes = [],
  currentPath,
  languages,
  themeLabel,
}: SiteHeaderProps) {
  // The mobile menu is a native popover: the browser opens and closes it
  // (button, Escape, tap outside) with or without JavaScript. Script is only
  // needed to close it after an in-app navigation keeps the page mounted.
  // The server does not know the visitor's page (the pages are prerendered),
  // so it marks one only when the app says which it is; HeaderBehavior
  // marks it in the browser otherwise.
  const markCurrent = (item: NavItem) => currentPath !== undefined && canBeCurrent(item) && isCurrentPath(currentPath, item.href, localePrefixes)
  // The picker wants the page without its language; currentPath may have one.
  const languagePath = languages?.path ?? (currentPath === undefined ? undefined : stripLocale(currentPath))

  // Solid, not see-through: the brand kit puts the logo on a solid surface,
  // never over the page scrolling underneath.
  return (
    <header data-site-header="" className="site-header sticky top-0 z-50 border-b bg-background print:hidden">
      <div className="shell flex h-16 items-center gap-3 lg:gap-6">
        <Link
          href={homeHref}
          className={cn('-m-1 flex shrink-0 items-center rounded-md p-1', appName && 'gap-3')}
          aria-label={homeLabel}
        >
          <Logo />
          {appName && <span className="border-l py-1 pl-3 text-sm font-semibold text-foreground">{appName}</span>}
        </Link>

        <nav aria-label={navLabel} className="hidden lg:block">
          {/* The bar stops growing at 72rem, where every link shows. The
              spacing is sized so they fit on one line there in every
              language; below it, where the wide-only ones are left out, a
              long label may wrap. */}
          <ul className="flex items-center">
            {nav.filter((link) => !link.mobileOnly).map((link) => {
              return (
                <li key={link.href} className={cn(link.wideOnly && 'hidden min-[72rem]:block')}>
                  <SiteLink
                    href={link.href}
                    external={link.external}
                    newTab={newTabLabel}
                    aria-current={markCurrent(link) ? 'page' : undefined}
                    data-nav-link={canBeCurrent(link) ? '' : undefined}
                    className="inline-flex items-center gap-1 rounded-md px-2.5 py-2 text-sm font-medium text-muted-foreground transition-colors hover:text-foreground aria-[current=page]:text-foreground min-[72rem]:whitespace-nowrap"
                  >
                    {link.label}
                    {isExternal(link.href, link.external) && (
                      <ArrowUpRight aria-hidden="true" className="size-3.5 opacity-60" />
                    )}
                  </SiteLink>
                </li>
              )
            })}
          </ul>
        </nav>

        <div className="ml-auto flex items-center gap-2">
          {switcher && (
            // Escape and a move of focus out of the open menu close it
            // (HeaderBehavior, for any details marked data-header-menu).
            <details data-header-menu="" className="relative hidden lg:block">
              <summary
                aria-label={switcher.label}
                className={`${ghostIconButtonClass} cursor-pointer list-none [&::-webkit-details-marker]:hidden`}
              >
                <LayoutGrid aria-hidden="true" className="size-[18px]" />
              </summary>
              <ul className="absolute top-full right-0 z-50 mt-2 w-44 rounded-xl border bg-popover p-1.5 text-popover-foreground shadow-xl">
                {switcher.apps.map((app) => (
                  <li key={app.href}>
                    <a
                      href={app.href}
                      aria-current={app.current ? 'true' : undefined}
                      className="flex items-center justify-between rounded-md px-3 py-2 text-sm font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground aria-[current]:text-foreground"
                    >
                      {app.label}
                    </a>
                  </li>
                ))}
              </ul>
            </details>
          )}
          {languages && <LanguagePicker {...languages} path={languagePath} className="hidden sm:block" />}
          {themeLabel && <ThemeToggle label={themeLabel} />}
          {actions}
          <Button
            type="button"
            variant="ghost"
            size="icon-sm"
            className="text-foreground lg:hidden"
            popoverTarget={MOBILE_MENU_ID}
            aria-label={openMenuLabel}
          >
            <Menu aria-hidden="true" className="menu-icon-closed size-5" />
            <X aria-hidden="true" className="menu-icon-open hidden size-5" />
          </Button>
        </div>
      </div>

      <div
        id={MOBILE_MENU_ID}
        popover="auto"
        className="mobile-menu lg:hidden"
      >
        <nav aria-label={navLabel} className="shell py-4">
          <ul className="divide-y divide-border">
            {nav.map((link) => (
              <li key={link.href}>
                <SiteLink
                  href={link.href}
                  external={link.external}
                  newTab={newTabLabel}
                  aria-current={markCurrent(link) ? 'page' : undefined}
                  data-nav-link={canBeCurrent(link) ? '' : undefined}
                  className="flex items-center justify-between py-3.5 text-base font-medium text-foreground aria-[current=page]:text-link"
                >
                  {link.label}
                  {isExternal(link.href, link.external) && (
                    <ArrowUpRight aria-hidden="true" className="size-4 text-muted-foreground" />
                  )}
                </SiteLink>
              </li>
            ))}
          </ul>
          {typeof mobileFooter === 'function' ? <MobileFooterWithClose footer={mobileFooter} /> : mobileFooter}
          {languages && <LanguagePicker {...languages} path={languagePath} variant="list" className="mt-6 border-t pt-4 sm:hidden" />}
          {switcher && (
            <div className="mt-6 border-t pt-4">
              <p className="text-sm font-semibold text-foreground">{switcher.label}</p>
              <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-2 text-sm">
                {switcher.apps.map((app) => (
                  <li key={app.href}>
                    <a
                      href={app.href}
                      aria-current={app.current ? 'true' : undefined}
                      className="text-muted-foreground hover:text-foreground aria-[current]:font-medium aria-[current]:text-foreground"
                    >
                      {app.label}
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </nav>
      </div>
      <HeaderBehavior currentPath={currentPath} localePrefixes={localePrefixes} />
    </header>
  )
}
