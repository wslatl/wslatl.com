import { themeInitScript } from './init-script.mjs'

/**
 * Sets the visitor's saved theme before the first paint (init-script.mjs).
 * Put it first in the root layout's <head>, and add suppressHydrationWarning
 * to <html>, since the script may set data-theme on it:
 *
 *   <html lang={locale} suppressHydrationWarning>
 *     <head><ThemeScript /></head>
 *
 * On a page whose policy carries a nonce (the admin's), pass it, as
 * pageNonce() reads it. The public pages' policy names this script by its
 * hash (../csp/pages.ts) or allows inline script, so they pass none.
 */
export function ThemeScript({ nonce }: { nonce?: string }) {
  // The script is a constant of the kit's own; nothing from the request goes into it.
  // oxlint-disable-next-line react/no-danger -- see above
  return <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: themeInitScript }} />
}
