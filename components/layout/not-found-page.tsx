import type { Metadata } from 'next'
import { siteConfig } from '@/config/site'
import { localePath, locales, openGraphLocales, type Locale } from '@/i18n/config'
import { wordsFor } from '@/i18n/words'
import { buttonClass } from '@/platform/components/button-styles'
import { ErrorPage } from '@/platform/components/error-page'

/**
 * The title, description and Open Graph language of the 404 in `locale`.
 * Robots is set so the layout's "index, follow" is not left on a 404 beside
 * the framework's own noindex. scripts/check-seo.mjs checks each language's
 * 404 for its title, og:locale and that no robots tag allows indexing.
 */
export function notFoundMetadata(locale: Locale): Metadata {
  const t = wordsFor(locale, 'notFound')
  const title = `${t('metaTitle')} | ${siteConfig.brand}`
  return {
    // Absolute, so the [locale] layout's "%s | WSLATL" template does not add the brand twice.
    title: { absolute: title },
    description: t('body'),
    robots: { index: false },
    openGraph: {
      locale: openGraphLocales[locale],
      alternateLocale: locales.filter((other) => other !== locale).map((other) => openGraphLocales[other]),
      title,
      description: t('body'),
    },
    twitter: { title, description: t('body') },
  }
}

/**
 * The kit's 404 with this site's places to go and buttons, for both 404s:
 * app/global-not-found.tsx and app/[locale]/not-found.tsx. Server markup and
 * plain links only (buttonClass, not Button; <a>, not next/link), since Next
 * adds the client code of everything global-not-found.tsx reaches to every
 * route's first load.
 */
export function NotFoundPage({ locale }: { locale: Locale }) {
  const t = wordsFor(locale)
  const path = (href: string) => localePath(locale, href)
  const destinations = [
    { label: t('notFound.destinations.pricing'), href: path('/pricing') },
    { label: t('notFound.destinations.games'), href: path('/games') },
    { label: t('notFound.destinations.services'), href: path('/#services') },
    { label: t('notFound.destinations.legal'), href: path('/legal') },
  ]
  return (
    <ErrorPage
      variant="notFound"
      code="404"
      heading={t('notFound.heading')}
      destinations={destinations}
      actions={
        <>
          <a href={path('/')} className={buttonClass()}>
            {t('notFound.home')}
          </a>
          <a href={siteConfig.links.discord} target="_blank" rel="noopener noreferrer" className={buttonClass('outline')}>
            {t('notFound.askOnDiscord')}
            <span className="sr-only">{t('header.newTab')}</span>
          </a>
        </>
      }
    >
      {t('notFound.body')}
    </ErrorPage>
  )
}
