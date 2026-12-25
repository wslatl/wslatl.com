/**
 * /.well-known/security.txt (RFC 9116): where to report a security problem.
 *
 *   // app/.well-known/security.txt/route.ts
 *   import platform from '@/platform.config.mjs'
 *   import { createSecurityTxtRoute } from '@/platform/lib/security-txt'
 *
 *   export const dynamic = 'force-dynamic'
 *   export const { GET } = createSecurityTxtRoute({ url: platform.url })
 *
 * The date it expires on is worked out for each request, so it never runs out
 * while the site is up. A file, or a route the build writes once, keeps the
 * date it was made with: that is what force-dynamic is for.
 */

export const SECURITY_TXT_PATH = '/.well-known/security.txt'

/** Where every WSLATL site takes a report, with the subject its SECURITY.md asks for. */
const CONTACT = 'mailto:support@wslatl.com?subject=Security'

/** How far ahead it expires. RFC 9116 asks for under a year. */
const DAYS = 180

const DAY_MS = 24 * 60 * 60 * 1000

export function securityTxt({ url, now = new Date() }: { url: string; now?: Date }): string {
  // Midnight UTC, so the text stays the same all day.
  const expires = new Date((Math.floor(now.getTime() / DAY_MS) + DAYS) * DAY_MS)
  return [
    `Contact: ${CONTACT}`,
    `Expires: ${expires.toISOString()}`,
    'Preferred-Languages: en',
    `Canonical: ${new URL(SECURITY_TXT_PATH, url).href}`,
    '',
  ].join('\n')
}

export function createSecurityTxtRoute({ url }: { url: string }): { GET: () => Response } {
  return {
    GET: () =>
      new Response(securityTxt({ url }), {
        headers: { 'Content-Type': 'text/plain; charset=utf-8', 'Cache-Control': 'public, max-age=86400' },
      }),
  }
}
