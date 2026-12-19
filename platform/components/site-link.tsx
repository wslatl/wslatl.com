import Link from 'next/link'
import { isExternal, PlainLink, type LinkProps } from './plain-link'

export { isExternal }

/**
 * One link component for internal routes and off-site links. Off-site links
 * open in a new tab without leaking `window.opener`, say so to screen
 * readers, and never go through the client-side router. For a page that
 * must not load the router at all (app/global-not-found.tsx), PlainLink.
 */
export function SiteLink({ href, newTab, external, children, ...props }: LinkProps) {
  if (isExternal(href, external)) {
    return (
      <PlainLink href={href} newTab={newTab} external {...props}>
        {children}
      </PlainLink>
    )
  }
  return (
    <Link href={href} {...props}>
      {children}
    </Link>
  )
}
