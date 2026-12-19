import { headers } from 'next/headers'
import { defaultLocale, isLocale, type Locale } from './config'

/**
 * The language of the request, for the one page that has no [locale] to
 * read it from: app/global-not-found.tsx, which Next renders as a whole
 * document for an address no route matches (README, "The 404 page's server
 * render").
 *
 * The proxy's language step (./proxy.ts) puts the language it found in the
 * address on the request as x-next-intl-locale, and drops any such header
 * the visitor sent, so what is read here is the proxy's own answer: 'es'
 * for /es/nope, English for /nope. Anything else, or no header at all (a
 * request the proxy gave no language, such as an address it hands on as
 * a file), is English. It reads the request's headers, so only that page is
 * rendered on request; every other page stays prerendered.
 *
 * One exception: the proxy's matcher skips /_next/, so for a 404 under
 * /_next/ the header is whatever the visitor sent. That only picks which of
 * the five languages their own 404 is in (anything else is English), and a
 * 404 is never cached, so nobody else sees it.
 */
export async function requestLanguage(): Promise<Locale> {
  const found = (await headers()).get('x-next-intl-locale')
  return found !== null && isLocale(found) ? found : defaultLocale
}
