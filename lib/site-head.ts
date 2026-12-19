import type { Metadata, Viewport } from 'next'
import { siteConfig } from '@/config/site'
import { openGraphLocales } from '@/i18n/config'
import { ogImage } from '@/lib/metadata'

/*
 * The public pages' metadata and viewport, for app/[locale]/layout.tsx and
 * app/global-not-found.tsx, which has no layout above it. A module of their
 * own, because the 404 must not import the layout: Next adds the client code
 * of everything the 404 reaches to every route (tests/static-404.test.ts).
 */

// Only a fallback: every page sets its own title and description.
const title = `${siteConfig.brand}: Game Server, VPS and Dedicated Hosting in Missouri`
const description =
  'WSLATL is a small, application-only hosting company in Missouri: game servers, VPS, dedicated servers and web hosting, and we actually pick up.'

export const metadata: Metadata = {
  metadataBase: new URL(siteConfig.siteUrl),
  title: {
    default: title,
    template: `%s | ${siteConfig.brand}`,
  },
  description,
  applicationName: siteConfig.brand,
  authors: [{ name: siteConfig.name }],
  creator: siteConfig.name,
  publisher: siteConfig.name,
  category: 'technology',
  formatDetection: {
    email: false,
    address: false,
    telephone: false,
  },
  // Google shows the favicon beside every result. It takes PNG or ICO (not
  // SVG), square and larger than 48px, so the 192px PNG is listed for it; the
  // ICO holds the brand kit's own 16, 32 and 48px marks for browser tabs. The
  // mark's colours read on light and dark alike, so these are transparent.
  icons: {
    icon: [
      { url: '/favicon.ico', sizes: '16x16 32x32 48x48' },
      { url: '/icon-192.png', type: 'image/png', sizes: '192x192' },
    ],
    apple: [{ url: '/apple-icon.png', sizes: '180x180' }],
  },
  manifest: '/manifest.webmanifest',
  openGraph: {
    type: 'website',
    locale: openGraphLocales.en,
    siteName: siteConfig.brand,
    title,
    description,
    images: [ogImage],
  },
  twitter: {
    card: 'summary_large_image',
    title,
    description,
    images: [{ url: ogImage.url, alt: ogImage.alt }],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
}

export const viewport: Viewport = {
  // The brand blue, matching --primary. Discord and Slack colour the strip
  // down the side of a shared link with this, so near-black read as a fault
  // rather than as a choice.
  themeColor: siteConfig.themeColor,
  colorScheme: 'light dark',
  width: 'device-width',
  initialScale: 1,
}
