import { FooterBody, MiniFooterBody, type MiniFooterProps, type SiteFooterProps } from './footer-body'
import { PlainLink } from './plain-link'

/**
 * SiteFooter and MiniFooter with plain links, for app/global-not-found.tsx
 * only. Next adds the client code that file reaches to the first load of
 * every route, and the client-side router is about 30 kB of it. The same
 * markup and props; everywhere else, SiteFooter or MiniFooter.
 */
export function StaticFooter(props: SiteFooterProps) {
  return <FooterBody {...props} Link={PlainLink} />
}

export function StaticMiniFooter(props: MiniFooterProps) {
  return <MiniFooterBody {...props} Link={PlainLink} />
}
