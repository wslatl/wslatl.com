import { notFound } from 'next/navigation'
import { isLocale, locales } from '@/i18n/config'
import { getLocale, setLocale } from '@/i18n/locale'
import { words } from '@/i18n/words'
import { SkipLink } from '@/platform/components/main'
import { fontClassNames } from '@/platform/fonts'
import { ThemeScript } from '@/platform/theme'
import '../globals.css'

export { metadata, viewport } from '@/lib/site-head'

/**
 * This one setting covers every route below, which is why the pages do not
 * repeat it: the framework reads it from the top of the tree. Left false, it
 * rejects any address whose parameters were not built ahead of time (an
 * unknown game, a mistyped document) before the page can run, answering with
 * its own bare 404 page and logging an error for every bot that probes one.
 * True lets the page run and call notFound(), which is what renders ours.
 * A made-up game, document or partner never gets that far: Next keeps a
 * note of every such page it draws, for as long as the server runs, so
 * proxy.ts sends each one one segment deeper instead (unlistedPage in
 * i18n/routing.ts), where no route matches, so app/global-not-found.tsx
 * draws it and keeps nothing.
 *
 * Nothing renders under a made-up language: proxy.ts gives every request a
 * real one before it reaches a route (i18n/routing.ts), and the layout below
 * answers 404 for any that still gets through.
 */
export const dynamicParams = true

export function generateStaticParams() {
  return locales.map((locale) => ({ locale }))
}


export default async function RootLayout({
  children,
  params,
}: Readonly<{
  children: React.ReactNode
  params: Promise<{ locale: string }>
}>) {
  // A language that is not ours is a 404, never a page: rendered, it would be
  // a copy of a real page with its own canonical address. proxy.ts should
  // never let one through, so this is the backstop if a path skips it. The
  // framework's own 404 answers here, since ours lives inside this layout.
  const requested = (await params).locale
  if (!isLocale(requested)) notFound()
  // Set before anything below renders: every Server Component under here
  // reads the language from this (i18n/locale.ts).
  setLocale(requested)
  const locale = getLocale()
  const t = words()

  return (
    // The kit's three typefaces (Geist, Geist Mono and Instrument Serif), by
    // the names its stylesheet reads.
    <html lang={locale} suppressHydrationWarning className={fontClassNames}>
      <head>
        <ThemeScript />
      </head>
      <body className="min-h-dvh font-sans antialiased">
        <SkipLink>{t('header.skipToContent')}</SkipLink>
        {children}
      </body>
    </html>
  )
}
