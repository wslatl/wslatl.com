/**
 * Whether the page that sent a request is on this same site: the browser
 * says so in Origin, and in Sec-Fetch-Site when it sends one. Next checks its
 * own Server Actions the same way. Plain, with no server-only import, so the
 * app's proxy.ts can use it as well as the admin's routes.
 *
 * Origin must be the app's own address, `site` (`url` in its
 * platform.config.mjs), or the host the request itself was sent to, for a
 * local run or a trial on another address. X-Forwarded-Host is never read:
 * any client can write it, so a script could make it match a foreign Origin.
 */
export function sameOrigin(headers: Headers, site?: string): boolean {
  const fetchSite = headers.get('sec-fetch-site')
  if (fetchSite && fetchSite !== 'same-origin') return false
  const origin = headers.get('origin')
  if (!origin || origin === 'null') return false
  try {
    const from = new URL(origin)
    if (site && from.origin === new URL(site).origin) return true
    return from.host === headers.get('host')?.trim().toLowerCase()
  } catch {
    return false
  }
}
