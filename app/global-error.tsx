'use client'

import { usePathname } from 'next/navigation'
import { defaultLocale, isLocale, localePath } from '@/i18n/config'
import { errorCopy } from '@/i18n/error-copy'
import { GlobalErrorPage, globalErrorLinkStyle } from '@/platform/components/global-error-page'
// The site's stylesheet as well as the page's inline styles, which are there
// for when the stylesheet is gone. No policy blocks them: React sets them in
// the browser, and style-src holds only what the server sends.
import './globals.css'

// Written out, not read from config/site.ts: this file is part of every page's
// first load, the admin's included, and would take the whole configuration
// with it. tests/error-pages.test.ts holds both to what the site uses.
const brand = 'WSLATL'
const discord = '/discord'

/**
 * The last resort: a crash in a root layout takes the layout with it, so the
 * kit's page brings its own <html> and <body>, styled inline because the
 * stylesheet may be gone too. Every other crash is caught nearer the page
 * (app/[locale]/error.tsx, app/admin/error.tsx). The language comes from the
 * address, and the admin has none, so it reads as English.
 */
export default function GlobalError({ retry }: { error: Error & { digest?: string }; retry: () => void }) {
  const first = usePathname()?.split('/')[1]
  const locale = first && isLocale(first) ? first : defaultLocale
  const t = errorCopy[locale]

  return (
    <GlobalErrorPage
      lang={locale}
      title={`${t.heading} | ${brand}`}
      heading={t.heading}
      retryLabel={t.tryAgain}
      onRetry={retry}
      homeHref={localePath(locale, '/')}
      homeLabel={t.home}
    >
      {t.bodyPrefix}{' '}
      {/* Classes and inline styles both: the inline styles for when the
          stylesheet itself is gone. */}
      <a
        href={discord}
        target="_blank"
        rel="noopener noreferrer"
        className="text-link underline underline-offset-4"
        style={globalErrorLinkStyle}
      >
        {t.discordLink}
        <span
          className="sr-only"
          style={{
            position: 'absolute',
            width: 1,
            height: 1,
            padding: 0,
            margin: -1,
            overflow: 'hidden',
            clip: 'rect(0, 0, 0, 0)',
            whiteSpace: 'nowrap',
            borderWidth: 0,
          }}
        >
          {t.newTab}
        </span>
      </a>{' '}
      {t.bodySuffix}
    </GlobalErrorPage>
  )
}
