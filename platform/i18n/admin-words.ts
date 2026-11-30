import type { Locale } from './config'

/**
 * Where the kit's admin finds the app's own admin words
 * (messages/admin/<locale>.json), for the few it shows itself: a feature's
 * sentence on the NeedsSettings panel, and the namespaces a page hands its
 * client islands.
 *
 * createRequestConfig tells it, as the app's i18n/request.ts is loaded,
 * which next-intl does before any page that reads a word. The admin never
 * imports next-intl/server itself: that would take the app's request
 * config, and next/root-params with it, into the server's start
 * (instrumentation.ts), where Next refuses them.
 *
 * On globalThis, because Next may load this module more than once in one
 * server; it holds a function and no words.
 */
type AdminWordsLoader = (locale: Locale) => Promise<Record<string, unknown>>

const key = Symbol.for('wslatl.i18n.appAdminWords')
const store = globalThis as typeof globalThis & { [key]?: AdminWordsLoader }

/** Called by createRequestConfig with the app's adminMessages, already in the languages they are written in. */
export function provideAdminWords(load: AdminWordsLoader | null): void {
  if (load) store[key] = load
  else delete store[key]
}

/** The app's own admin words in a language (what next-intl puts under `admin`), or null when the app gives none. */
export async function appAdminWords(locale: Locale): Promise<Record<string, unknown> | null> {
  const load = store[key]
  return load ? load(locale) : null
}
