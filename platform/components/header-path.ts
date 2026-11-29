/** The path without a leading language segment (`/es/pricing` is `/pricing`). */
function stripPrefix(path: string, prefixes: readonly string[]): string {
  const [, first = '', ...rest] = path.split('/')
  return prefixes.includes(first) ? `/${rest.join('/')}` : path
}

/**
 * Whether `href` is the page at `pathname`, or a page above it. Both are
 * compared without their language: an English page can be prerendered under
 * a prefix while its links have none, so comparing them as they are would
 * never mark the current page.
 */
export function isCurrentPath(pathname: string, href: string, prefixes: readonly string[]): boolean {
  const [page, link] = [stripPrefix(pathname, prefixes), stripPrefix(href, prefixes)]
  return link === '/' ? page === '/' : page === link || page.startsWith(`${link}/`)
}
