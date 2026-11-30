import { cn } from '../../lib/cn'
import type { Locale } from '../../i18n/config'
import { appAdminWords } from '../../i18n/admin-words'
import { adminMessages } from '../../i18n/messages'
import { AdminTextProvider, type AppAdminMessages } from '../components/admin-text'
import { markKitPage, pageLanguage } from '../server/page-language'
import { adminText } from '../server/text'
import { languageName } from './format'
import { Icon } from './icon'
import { pageWidths, space, type PageWidth } from './space'

export type PageProps = {
  /** narrow: 720px, for a form on its own. default: 1200px, most pages. full: the whole content area, for wide tables, logs and the editor. Left out, default, or full with admin.wide. */
  width?: PageWidth
  /** The app's admin namespaces this page's client islands read, such as "admin.guides.editor". Only these reach the browser. */
  messages?: readonly string[]
  /** Whose words the page is in: the app's (the default), or the kit's own, which are in every language. */
  source?: 'app' | 'kit'
  className?: string
  children: React.ReactNode
}

/** A namespace of the app's admin words: "admin", or a path under it such as "admin.guides.editor". */
const adminNamespace = /^admin(?:\.[A-Za-z0-9_-]+)*$/

/**
 * The parts of the app's messages a page names, each at its full path,
 * and nothing else. A namespace outside the app's admin words is refused:
 * a page must never hand a public page's words, or any other, to the
 * browser by mistake.
 */
export function pickMessages(all: Record<string, unknown>, namespaces: readonly string[]): AppAdminMessages {
  const picked: AppAdminMessages = {}
  for (const namespace of namespaces) {
    const path = namespace.split('.')
    // A name that walks into an object's prototype is no namespace, and writing it could change every object.
    if (!adminNamespace.test(namespace) || path.some((key) => key === '__proto__' || key === 'prototype' || key === 'constructor')) {
      throw new Error(`<Page messages> takes the app's admin namespaces, such as "admin.guides"; "${namespace.slice(0, 80)}" is not one.`)
    }
    let found: unknown = all
    for (const key of path) found = typeof found === 'object' && found !== null && Object.hasOwn(found, key) ? (found as Record<string, unknown>)[key] : undefined
    if (found === undefined) continue
    let into = picked
    for (const key of path.slice(0, -1)) into = (into[key] ??= {}) as AppAdminMessages
    // A copy, so nothing here can change the messages next-intl keeps for the request.
    into[path[path.length - 1]] = structuredClone(found)
  }
  return picked
}

/** The one line in the admin's language over a page that is in English because the app's words are not in it yet. */
function NotTranslated({ admin }: { admin: Locale }) {
  const t = adminText(admin)
  return (
    <p lang={admin} className="flex items-start gap-2 text-sm text-pretty text-muted-foreground">
      <Icon name="languages" className="mt-0.5 text-info" />
      <span>{t('ui.notTranslated', { language: languageName(admin) })}</span>
    </p>
  )
}

/**
 * The page container (the admin UI spec, 4.1): its width, left-aligned one
 * gutter from the sidebar, a container named "page" that everything inside
 * answers to, and 32px between its parts (24px on a phone).
 *
 * It carries the page's language: the admin's on the kit's own pages, and
 * on the app's pages the language its admin words are really in (English,
 * under one line in the admin's language, while admin.languages leaves the
 * admin's language out). Every kit word and format inside follows it, on
 * the server (contentLocale) and in the browser (a second AdminTextProvider,
 * with the app's namespaces the page names).
 */
export async function Page({ width, messages = [], source = 'app', className, children }: PageProps) {
  if (source === 'kit') markKitPage()
  const { admin, content, wide } = pageLanguage()
  const words = messages.length > 0 ? await appAdminWords(content) : null
  const app = words ? pickMessages({ admin: words }, messages) : undefined
  const english = content !== admin
  return (
    <div data-admin-page="" lang={content} className={cn('@container/page flex w-full min-w-0 flex-col', space.page, pageWidths[width ?? (wide ? 'full' : 'default')], className)}>
      {english && <NotTranslated admin={admin} />}
      {english || app ? (
        <AdminTextProvider locale={content} messages={adminMessages(content)} app={app}>
          {children}
        </AdminTextProvider>
      ) : (
        children
      )}
    </div>
  )
}
