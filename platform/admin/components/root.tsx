import '../admin.css'
import type { Locale } from '../../i18n/config'
import type { AdminMessages } from '../text'
import { AdminTextProvider } from './admin-text'
import { ThemeScript } from '../../theme/script'
import { geist, geistMono, instrumentSerif } from './fonts'

/**
 * The admin's own <html>: a root layout beside the public site's, in the
 * admin's language, with nothing from the public layout (header, structured
 * data). The admin class is what admin.css hangs on. The theme script in
 * the head puts a saved light or dark choice on <html> before the first
 * paint; it takes the page's CSP nonce, which the admin's layout reads.
 * Its client components get their words from the provider; left without a
 * language, it is English, and they say theirs in English.
 */
export function AdminRoot({ locale = 'en', messages, nonce, children }: { locale?: Locale; messages?: AdminMessages; nonce?: string; children: React.ReactNode }) {
  return (
    <html lang={locale} suppressHydrationWarning className={`admin ${geist.variable} ${geistMono.variable} ${instrumentSerif.variable}`}>
      {/* oxlint-disable-next-line next/no-head-element -- the app router's root layout takes <head>, and the theme script must run before the first paint */}
      <head>
        <ThemeScript nonce={nonce} />
      </head>
      <body className="min-h-dvh font-sans antialiased">
        {messages ? (
          <AdminTextProvider locale={locale} messages={messages}>
            {children}
          </AdminTextProvider>
        ) : (
          children
        )}
      </body>
    </html>
  )
}
