/** An address inside the admin, the only place an answer may send the owner: never another site, never a path that only starts with /admin. */
export function adminAddress(href: string | null | undefined): string | null {
  if (!href || href.includes('\\') || href.startsWith('//')) return null
  return /^\/admin(?:[/?#]|$)/.test(href) ? href : null
}
