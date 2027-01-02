import { CopyrightLine } from './copyright-line'
import { FooterBody, MiniFooterBody, type MiniFooterProps, type SiteFooterProps } from './footer-body'
import { SiteLink } from './site-link'

export type { FooterColumn, FooterLink, MiniFooterProps, SiteFooterProps } from './footer-body'

/** A plain line gets a year that moves on by itself; anything else is drawn as the app made it. */
const dated = (legal: React.ReactNode) => (typeof legal === 'string' ? <CopyrightLine text={legal} /> : legal)

/**
 * The main website's footer: the lockup and a sentence on the left, four
 * columns of links on the right, and a ruled bottom line. Its links go
 * through the client-side router; on the 404 page, StaticFooter.
 */
export function SiteFooter(props: SiteFooterProps) {
  return <FooterBody {...props} legal={dated(props.legal)} Link={SiteLink} />
}

/** The other apps' footer: one line of text and a few links, under a rule. On the 404 page, StaticMiniFooter. */
export function MiniFooter(props: MiniFooterProps) {
  return <MiniFooterBody {...props} legal={dated(props.legal)} Link={SiteLink} />
}
