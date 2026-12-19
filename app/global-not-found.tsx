import type { Metadata } from 'next'
import { NotFoundPage, notFoundMetadata } from '@/components/layout/not-found-page'
import { StaticSiteFooter } from '@/components/layout/static-footer'
import { mainNav } from '@/data/nav'
import { localePath } from '@/i18n/config'
import { setLocale } from '@/i18n/locale'
import { wordsFor } from '@/i18n/words'
import { metadata as siteMetadata } from '@/lib/site-head'
import { SkipLink } from '@/platform/components/main'
import { StaticHeader } from '@/platform/components/static-header'
import { fontClassNames } from '@/platform/fonts'
import { requestLanguage } from '@/platform/i18n/request-locale'
import { ThemeScript } from '@/platform/theme/script'
import './globals.css'

export { viewport } from '@/lib/site-head'

// The whole document for an address no route matches (a made-up page, or one
// proxy.ts sends one segment deeper: unlistedPage in i18n/routing.ts), so the
// 404 status, <html lang>, the header and the words are in the first byte of
// the answer (platform/i18n/README.md, "The 404 page's server render"). It
// reads the request's language header, so it is drawn for each request and
// keeps nothing. app/[locale]/not-found.tsx stays for notFound() in a page.
//
// Next adds the client code of everything this file reaches to the first load
// of EVERY route, the admin's included. So it reaches none: the kit's
// StaticHeader and this site's StaticSiteFooter, plain links, and the
// metadata from lib/site-head rather than the layout.
// tests/static-404.test.ts keeps it that way.
export async function generateMetadata(): Promise<Metadata> {
  return { ...siteMetadata, ...notFoundMetadata(await requestLanguage()) }
}

export default async function GlobalNotFound() {
  const locale = await requestLanguage()
  // For the footer, which reads the language the way every page's does.
  setLocale(locale)
  const t = wordsFor(locale)
  // The bar's links that fit beside the mark from 40rem in every language.
  const nav = mainNav(t, locale).filter((link) => !link.wideOnly && !link.external)
  return (
    <html lang={locale} suppressHydrationWarning className={fontClassNames}>
      {/* oxlint-disable-next-line next/no-head-element -- a whole document, as the root layout is */}
      <head>
        <ThemeScript />
      </head>
      <body className="min-h-dvh font-sans antialiased">
        <SkipLink>{t('header.skipToContent')}</SkipLink>
        <StaticHeader homeHref={localePath(locale, '/')} homeLabel={t('header.home')} nav={nav} navLabel={t('header.mainNav')} />
        <NotFoundPage locale={locale} />
        <StaticSiteFooter />
      </body>
    </html>
  )
}
