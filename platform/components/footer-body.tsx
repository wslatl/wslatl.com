/// <reference types="next/image-types/global" />
import lockup from '../brand/lockup/wslatl-lockup.png'
import type { LinkProps } from './plain-link'
import { cn } from '../lib/cn'

export interface FooterLink {
  label: string
  href: string
  /** Treat as off-site although it is not an absolute URL. */
  external?: boolean
}

export interface FooterColumn {
  /** The column's heading, which also names its nav. */
  title: string
  links: FooterLink[]
}

export interface SiteFooterProps {
  /** The link columns. The grid is built for four. */
  columns: FooterColumn[]
  /** What a screen reader hears after a link that opens a new tab. */
  newTabLabel: string
  /**
   * The lockup (the mark with the name) above `about`, named for a screen
   * reader by this text ("WSLATL"). The main website's footer has it; leave
   * it out where the header already shows the mark and the app's name.
   */
  lockupLabel?: string
  /** The block on the left: a sentence about the company, a contact line. */
  about?: React.ReactNode
  /** The line at the bottom left, for example the rights notice. */
  legal: React.ReactNode
  /** The link at the bottom right. */
  credit?: FooterLink
  className?: string
}

/** The link a footer draws its links with: SiteLink on a normal page, PlainLink on the 404 (static-footer.tsx). */
export type FooterLinkComponent = (props: LinkProps) => React.ReactNode

/** A bundler gives an image import as an object with `src`; a test runner gives the address itself. */
const lockupSrc = typeof lockup === 'string' ? lockup : (lockup as { src: string }).src

/**
 * The main website's footer: the lockup and a sentence on the left, four
 * columns of links on the right, and a ruled bottom line. Drawn by SiteFooter
 * and StaticFooter, which only choose the link; this file imports none, so
 * the 404 page can draw it without next/link.
 */
export function FooterBody({ columns, newTabLabel, lockupLabel, about, legal, credit, className, Link }: SiteFooterProps & { Link: FooterLinkComponent }) {
  const brand = lockupLabel !== undefined || about
  return (
    <footer className={cn('mt-24 border-t pt-16 pb-10 print:hidden', className)}>
      <div className="shell">
        <div className={cn('grid grid-cols-1 gap-12', brand && 'lg:grid-cols-[16rem_minmax(0,1fr)] lg:gap-16')}>
          {brand && (
            <div>
              {lockupLabel !== undefined && (
                // The footer is below the fold on every page, so the lockup waits until it is near:
                // loaded eagerly, its 39 kB counted against every page's weight and first paint.
                // oxlint-disable-next-line nextjs/no-img-element -- the file is exported at the size it shows
                <img src={lockupSrc} alt={lockupLabel} width={224} height={64} loading="lazy" decoding="async" className="h-9 w-auto" />
              )}
              {about && <div className={cn('max-w-64 text-sm/relaxed text-muted-foreground', lockupLabel !== undefined && 'mt-4')}>{about}</div>}
            </div>
          )}

          <div className="grid grid-cols-2 gap-x-8 gap-y-10 md:grid-cols-4">
            {columns.map((col) => (
              <nav key={col.title} aria-label={col.title}>
                <h2 className="text-sm font-semibold text-foreground">{col.title}</h2>
                <ul className="mt-3.5 space-y-2.5 text-sm">
                  {col.links.map((link) => (
                    <li key={`${col.title}-${link.label}`}>
                      <Link
                        href={link.href}
                        external={link.external}
                        newTab={newTabLabel}
                        className="text-muted-foreground transition-colors break-words hyphens-auto hover:text-foreground"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </nav>
            ))}
          </div>
        </div>

        <div className="mt-14 flex flex-col gap-2 border-t pt-6 text-[13px] text-subtle-foreground sm:flex-row sm:items-center sm:justify-between">
          <p>{legal}</p>
          {credit && (
            <p>
              <Link
                href={credit.href}
                external={credit.external}
                newTab={newTabLabel}
                className="transition-colors hover:text-foreground"
              >
                {credit.label}
              </Link>
            </p>
          )}
        </div>
      </div>
    </footer>
  )
}

export interface MiniFooterProps {
  /** The line on the left, for example the rights notice and a sentence about the company. */
  legal: React.ReactNode
  /** The few links on the right, such as the main website, status and the privacy policy. */
  links: FooterLink[]
  /** SocialLinks, after the links. */
  social?: React.ReactNode
  /** The links' accessible name, such as "Footer". */
  label: string
  /** What a screen reader hears after a link that opens a new tab. */
  newTabLabel: string
  className?: string
}

/** The other apps' footer: one line of text and a few links, under a rule. Drawn by MiniFooter and StaticMiniFooter. */
export function MiniFooterBody({ legal, links, social, label, newTabLabel, className, Link }: MiniFooterProps & { Link: FooterLinkComponent }) {
  return (
    <footer className={cn('mt-24 border-t py-8 text-[13px] text-subtle-foreground print:hidden', className)}>
      <div className="shell flex flex-wrap items-center justify-between gap-x-8 gap-y-4">
        <p>{legal}</p>
        <nav aria-label={label}>
          <ul className="flex flex-wrap gap-x-6 gap-y-2">
            {links.map((link) => (
              <li key={link.label}>
                <Link
                  href={link.href}
                  external={link.external}
                  newTab={newTabLabel}
                  className="text-muted-foreground transition-colors hover:text-foreground"
                >
                  {link.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        {social}
      </div>
    </footer>
  )
}
