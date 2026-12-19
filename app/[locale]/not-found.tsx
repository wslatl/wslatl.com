import type { Metadata } from 'next'
import { locale as requestedLocale } from 'next/root-params'
import { SiteHeader } from '@/components/layout/site-header'
import { Footer } from '@/components/layout/footer'
import { NotFoundPage, notFoundMetadata } from '@/components/layout/not-found-page'
import { TabTitle } from '@/components/layout/tab-title'
import { siteConfig } from '@/config/site'
import { defaultLocale, isLocale } from '@/i18n/config'
import { getLocale, setLocale } from '@/i18n/locale'
import { wordsFor } from '@/i18n/words'

/**
 * notFound() called inside a real page (a game, document or partner the
 * build did not make), drawn inside the public layout. An address no route
 * matches gets app/global-not-found.tsx instead, with the same words.
 */
export async function generateMetadata(): Promise<Metadata> {
  const requested = await requestedLocale()
  return notFoundMetadata(isLocale(requested) ? requested : defaultLocale)
}

export default async function NotFound() {
  // This page is rendered on its own, without the params of the page it
  // stands in for, so the language comes from the address instead. Reading a
  // header here would answer every 404 correctly and cost the whole site its
  // static pages, because a header is only knowable per request.
  // A language that is not ours is drawn in English, never refused again:
  // this page is what a refusal shows.
  const requested = await requestedLocale()
  setLocale(isLocale(requested) ? requested : defaultLocale)
  const locale = getLocale()
  const t = wordsFor(locale)

  return (
    // The framework renders this page on its own, outside the layout that
    // carries <html lang>, so the language is declared here instead.
    <div lang={locale}>
      <TabTitle title={`${t('notFound.metaTitle')} | ${siteConfig.brand}`} />
      <SiteHeader />
      <NotFoundPage locale={locale} />
      <Footer />
    </div>
  )
}
