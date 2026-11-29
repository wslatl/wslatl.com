'use client'

import { usePathname } from 'next/navigation'
import { useEffect } from 'react'
import { isCurrentPath } from './header-path'

/**
 * The only script the header needs, kept apart from its markup so the
 * markup (and everything it imports: class merging, button variants,
 * icons) stays on the server. This file imports none of those, on purpose:
 * whatever it imports ships to every page.
 *
 * The menu opens and closes natively without it, and every link works. With
 * it, the header also:
 *
 * - marks the current page (`aria-current="page"`) on the links the server
 *   tagged with `data-nav-link`, and moves the mark on a navigation that
 *   keeps the page mounted;
 * - closes the mobile menu on a tap on a link inside it, on a navigation,
 *   and when keyboard focus leaves it;
 * - closes a `<details data-header-menu>` (the app switcher, an app's own
 *   menu in `actions`) on Escape, returning focus to its summary, and when
 *   focus moves out of it.
 */
export function HeaderBehavior({ currentPath, localePrefixes }: { currentPath?: string; localePrefixes: string[] }) {
  const routerPath = usePathname()
  const pathname = currentPath ?? routerPath ?? '/'
  const prefixKey = localePrefixes.join('/')

  useEffect(() => {
    const header = document.querySelector<HTMLElement>('[data-site-header]')
    if (!header) return
    const prefixes = prefixKey ? prefixKey.split('/') : []
    for (const link of header.querySelectorAll<HTMLAnchorElement>('a[data-nav-link]')) {
      if (isCurrentPath(pathname, link.getAttribute('href') ?? '', prefixes)) link.setAttribute('aria-current', 'page')
      else link.removeAttribute('aria-current')
    }
    // A navigation that kept this page mounted leaves the menu open over the new one.
    closeMobileMenu()
  }, [pathname, prefixKey])

  useEffect(() => {
    const header = document.querySelector<HTMLElement>('[data-site-header]')
    const menu = document.getElementById(MOBILE_MENU_ID)
    if (!header) return

    const onClick = (event: MouseEvent) => {
      if (event.target instanceof Element && event.target.closest('a[href]')) closeMobileMenu()
    }
    // The menu covers the page, so once keyboard focus leaves it (Tab past the
    // last link) close it rather than let focus land on hidden content.
    const onMenuFocusOut = (event: FocusEvent) => {
      const next = event.relatedTarget
      if (!(next instanceof Element)) return
      if (menu?.contains(next) || next.getAttribute('popovertarget') === MOBILE_MENU_ID) return
      closeMobileMenu()
    }
    const onHeaderFocusOut = (event: FocusEvent) => {
      const details = event.target instanceof Element ? event.target.closest<HTMLDetailsElement>('details[data-header-menu]') : null
      if (!details) return
      const next = event.relatedTarget as Node | null
      if (!next || !details.contains(next)) details.open = false
    }
    const onHeaderKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !(event.target instanceof Element)) return
      const details = event.target.closest<HTMLDetailsElement>('details[data-header-menu]')
      if (!details?.open) return
      details.open = false
      details.querySelector('summary')?.focus()
    }

    menu?.addEventListener('click', onClick)
    menu?.addEventListener('focusout', onMenuFocusOut)
    header.addEventListener('focusout', onHeaderFocusOut)
    header.addEventListener('keydown', onHeaderKeyDown)
    return () => {
      menu?.removeEventListener('click', onClick)
      menu?.removeEventListener('focusout', onMenuFocusOut)
      header.removeEventListener('focusout', onHeaderFocusOut)
      header.removeEventListener('keydown', onHeaderKeyDown)
    }
  }, [])

  return null
}

export const MOBILE_MENU_ID = 'mobile-menu'

/** Closes the mobile menu. Safe before there is one, on the server and where popovers are not supported. */
export function closeMobileMenu() {
  if (typeof document === 'undefined') return
  document.getElementById(MOBILE_MENU_ID)?.hidePopover?.()
}

/**
 * The form of `mobileFooter` that is a function: it gets the close callback.
 * A function cannot cross from a server component, so only a client caller
 * can use it, and this runs it where the callback exists.
 */
export function MobileFooterWithClose({ footer }: { footer: (close: () => void) => React.ReactNode }) {
  return <>{footer(closeMobileMenu)}</>
}
