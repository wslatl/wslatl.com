import 'server-only'
import { cache } from 'react'
import { locales, type Locale } from '../../i18n/config'
import type { AdminText } from '../text'
import { adminText } from './text'

/**
 * Which language the page being rendered is in, once per request: a
 * request renders one page, so React's per-request cache is enough.
 *
 * The frame (the sidebar, the phone bar, the account menu) is always in the
 * admin's language. A page is in the admin's language too when it is one of
 * the kit's own (Updates, the Overview, the panels) or when the app's admin
 * words are written in it (admin.languages in platform.config.mjs); else it
 * is in English, the source every app writes first, with lang="en" on it.
 * Every kit word and format inside the page follows the page's language,
 * so nothing inside one page is ever mixed (the admin UI spec, 3.10).
 *
 * signedInPage() fills this in, first thing in every page; a kit page marks
 * itself as the kit's before its children render (<Page source="kit">).
 * Outside a server render, as in a unit test, React's cache keeps nothing,
 * so every call starts again from English.
 */
type PageState = { admin: Locale | null; languages: readonly Locale[]; kit: boolean; wide: boolean }

const state = cache((): PageState => ({ admin: null, languages: locales, kit: false, wide: false }))

/** What signedInPage() knows about the request: the admin's language, the languages the app's admin words are in, and admin.wide. */
export function setPageRequest(values: { admin: Locale; languages: readonly Locale[]; wide: boolean }): void {
  Object.assign(state(), values)
}

/** Marks the page being rendered as the kit's own, which is in the admin's language whatever the app's words are in. */
export function markKitPage(): void {
  state().kit = true
}

/** Whether the page being rendered is one of the kit's own. */
export function isKitPage(): boolean {
  return state().kit
}

/** The page's language: the admin's, when the page is the kit's or the app's words are in it, else English. */
export function contentLocaleFor(admin: Locale, languages: readonly Locale[], kit: boolean): Locale {
  return kit || languages.includes(admin) ? admin : 'en'
}

/** The admin's language, the page's language, and whether pages are wide by default, for the page being rendered. */
export function pageLanguage(): { admin: Locale; content: Locale; wide: boolean } {
  const { admin, languages, kit, wide } = state()
  const language = admin ?? 'en'
  return { admin: language, content: contentLocaleFor(language, languages, kit), wide }
}

/** The kit's words in the page's language, for a kit server component inside the page. */
export function contentText(): { locale: Locale; t: AdminText } {
  const { content } = pageLanguage()
  return { locale: content, t: adminText(content) }
}
