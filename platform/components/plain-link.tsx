/**
 * True for an absolute address, which leaves this site. An app whose own
 * short links (like /discord) redirect elsewhere marks those items with
 * `external` instead.
 */
export function isExternal(href: string, external?: boolean): boolean {
  return external ?? /^https?:\/\//i.test(href)
}

export type LinkProps = Omit<React.ComponentProps<'a'>, 'href'> & {
  href: string
  /** What a screen reader hears after an off-site link, in the page's language. */
  newTab: string
  /** Treat the address as off-site even though it is not an absolute URL. */
  external?: boolean
}

/**
 * SiteLink without the client-side router: every link is a plain <a>.
 * For what app/global-not-found.tsx draws, since Next adds the client code
 * that file reaches to the first load of every route, and next/link alone
 * is about 30 kB of it. Off-site links behave as SiteLink's do.
 */
export function PlainLink({ href, newTab, external, children, ...props }: LinkProps) {
  if (isExternal(href, external)) {
    return (
      <a href={href} target="_blank" rel="noopener noreferrer" {...props}>
        {children}
        <span className="sr-only">{newTab}</span>
      </a>
    )
  }
  return (
    <a href={href} {...props}>
      {children}
    </a>
  )
}
