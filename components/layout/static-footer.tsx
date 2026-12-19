import { words } from '@/i18n/words'
import { getLocale } from '@/i18n/locale'
import { StaticFooter } from '@/platform/components/static-footer'
import { FooterBlurb, footerParts } from './footer-parts'

/**
 * The footer of app/global-not-found.tsx: the same columns and bottom line
 * with plain links, and the about block without the scrambled email and the
 * share card, which are client islands. Next adds the client code of
 * everything the 404 reaches to every route's first load.
 */
export function StaticSiteFooter() {
  const locale = getLocale()
  const t = words()
  return <StaticFooter {...footerParts(locale, t)} about={<FooterBlurb t={t} />} />
}
