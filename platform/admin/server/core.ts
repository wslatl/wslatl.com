import 'server-only'
import type { PlatformConfig } from '../../config.mjs'
import { isLocale, locales, textIn, type LocalizedText, type Locale } from '../../i18n/config'
import type { AdminNavItem } from '../components/admin-nav'
import type { NavEntry } from '../nav'
import { adminRequest, type AdminAuth, type AdminUser } from './auth'
import { adminLog } from './request'
import { githubSettings, type GitHubSettings } from './settings'

/** One of the app's own admin pages, as platform.config.mjs names it: its words one string, or one for each language. */
export type AdminLink = { href: string; label: LocalizedText }

/** The app's settings as the admin uses them, from its platform.config.mjs. */
export type AdminApp = {
  /** The app's name beside the mark, such as "Guides". */
  name: string
  /** What the tab titles and screen readers call the admin's owner: "WSLATL", or "WSLATL Guides". */
  brand: string
  /** Where the app is live, and its host for "Go to knowledge.wslatl.com". */
  url: string
  host: string
  /** The repository its releases come from. */
  repo: string
  /** Which check platform.config.mjs asks for. */
  auth: 'password' | 'access' | 'custom'
  /** admin.nav as the config has it, pages and groups, for the request's own nav to fall back to. */
  nav: readonly NavEntry[]
  wide: boolean
  /** The app's own line for the sign-in card, or null for the kit's "Sign in to update the site." in each language. */
  signInText: LocalizedText | null
  /** The app's own admin pages shown on the Updates page. */
  updateLinks: readonly AdminLink[]
  /**
   * The languages the app's own admin words are written in (admin.languages),
   * English always among them. Its pages are in the admin's language when it
   * is one of these, and in English when it is not.
   */
  adminLanguages: readonly Locale[]
  /** How the app's server is restarted, which words the fixes the admin gives (admin.settings.restartHow): in a hosting panel, or with Docker Compose. */
  restartHow: 'panel' | 'compose'
}

export function adminApp(config: PlatformConfig): AdminApp {
  return Object.freeze({
    name: config.name,
    brand: config.name === 'WSLATL' ? 'WSLATL' : `WSLATL ${config.name}`,
    url: config.url,
    host: new URL(config.url).host,
    repo: config.repo,
    auth: config.admin.auth,
    nav: Object.freeze([...(config.admin.nav ?? [])]),
    wide: config.admin.wide === true,
    signInText: config.admin.signInText ?? null,
    updateLinks: Object.freeze(config.admin.updateLinks?.map((link) => Object.freeze({ ...link })) ?? []),
    adminLanguages: Object.freeze(locales.filter((locale) => (config.admin.languages ?? locales).includes(locale))),
    restartHow: config.admin.settings?.restartHow ?? 'panel',
  })
}

/** The app's own admin pages with their words in one language, as the header and the Updates page show them. */
export function linksIn(links: readonly AdminLink[], locale: Locale): AdminNavItem[] {
  return links.map(({ href, label }) => ({ href, label: textIn(label, locale) }))
}

/**
 * What the admin has once it is on. The GitHub settings matter for updating
 * alone: github is null while one is missing or broken, and updatesOff then
 * says why, one sentence for each setting and never its value. Every other
 * admin page and route works either way.
 */
export type AdminSettings = { github: GitHubSettings | null; updatesOff: readonly string[] }

/** Someone signed in, as the kit's pages and routes see them: locale is the account's own language, or null when it keeps none. */
export type SignedIn = { name: string; mayUpdate: boolean; locale: Locale | null }

export type AdminCore = {
  app: AdminApp
  /** The app's check, or null for the ready-made files of an app whose check is its own. */
  auth: AdminAuth | null
  signInPath: string
  signOutPath: string
  /**
   * The settings when the admin is on, or null when it is off: when what
   * signing in needs is missing or broken (the shared password's two
   * settings, or the app's own check's problems). Off means a 404 on every
   * admin page and route, never a page that explains why: the reasons go to
   * the server log, once, where only the owner sees them. A GitHub setting
   * missing or broken leaves the admin on with updates off, also logged once.
   */
  settings(): Promise<AdminSettings | null>
  /** Why updates are off, one sentence for each setting, in a language: what settings() says in English for the log. */
  updatesOffIn(locale: Locale): string[]
  /** Who sent a request, from its headers, or null when nobody is signed in. */
  user(headers: Headers): Promise<SignedIn | null>
}

// On globalThis, because Next may load this module more than once in one
// server, and a problem must still be logged once.
const loggedKey = Symbol.for('wslatl.admin.problemsLogged')
const store = globalThis as typeof globalThis & { [loggedKey]?: Map<string, string> }

/** A name fit for the log and the update request: printable, and short. */
// oxlint-disable-next-line no-control-regex -- it finds control characters on purpose, to take them out or refuse them
const printable = (name: string) => name.replace(/[\u0000-\u001f\u007f]/g, ' ').trim().slice(0, 100)

/** Logs a line once for as long as it stays the same, and forgets it once it is null. */
function report(key: string, line: string | null) {
  // Looked up each time, like every other store on globalThis, so what a
  // restart forgets is forgotten here too.
  const logged = (store[loggedKey] ??= new Map())
  if (line === null) logged.delete(key)
  else if (logged.get(key) !== line) {
    logged.set(key, line)
    adminLog(line)
  }
}

const failure = (error: unknown) => (error instanceof Error ? error.message : String(error))

export function adminCore(config: PlatformConfig, auth: AdminAuth | null): AdminCore {
  const app = adminApp(config)
  const id = `${auth?.kind ?? 'none'} ${app.repo}`

  async function problems(): Promise<string[]> {
    if (!auth) {
      return [
        'admin.auth is "custom" in platform.config.mjs, so the ready-made admin files are off. Use the pages and routes from createAdmin, made with the app\'s own check.',
      ]
    }
    const found: string[] = []
    // "access" is the shared password until ACCESS_URL is set (accessAuth), and
    // an app's own check is Access once it is (accessOr).
    const either = (app.auth === 'access' && auth.kind === 'password') || (app.auth === 'custom' && auth.kind === 'access')
    if (auth.kind !== app.auth && !either) {
      found.push(`admin.auth is "${app.auth}" in platform.config.mjs, but the admin was made with a "${auth.kind}" check.`)
    }
    try {
      found.push(...(await auth.problems(process.env)))
    } catch (error) {
      found.push(`The app's admin check could not say whether it can run: ${failure(error)}`)
    }
    return found
  }

  return {
    app,
    auth,
    // Read each time: accessOr's depend on a setting.
    get signInPath() {
      return auth?.signInPath ?? '/admin/login'
    },
    get signOutPath() {
      return auth?.signOutPath ?? '/admin/api/logout'
    },
    async settings() {
      const found = await problems()
      if (found.length > 0) {
        report(id, `the admin is off, so every admin address answers 404. ${found.join(' ')}`)
        return null
      }
      report(id, null)
      const { github, problems: updatesOff } = githubSettings(process.env, app.repo)
      // A trial start (PLATFORM_TRIAL=1) gets no GITHUB_TOKEN, on purpose
      // (scripts/serve.mjs), so updates are always off there. Saying so would
      // put a false alarm in every update's log; the live server reports its
      // own settings as it starts.
      const trial = process.env.PLATFORM_TRIAL === '1'
      report(`${id} updates`, updatesOff.length > 0 && !trial ? `updates are off, and the rest of the admin works. ${updatesOff.join(' ')}` : null)
      return { github, updatesOff: Object.freeze([...updatesOff]) }
    },
    updatesOffIn: (locale) => githubSettings(process.env, app.repo, locale).problems,
    async user(headers) {
      if (!auth) return null
      try {
        const found: AdminUser | null = await auth.user(adminRequest(headers), process.env)
        const name = typeof found?.name === 'string' ? printable(found.name) : ''
        // A language that is not one of the five counts as none, and the cookie decides.
        const locale = found && isLocale(found.locale) ? found.locale : null
        return found && name ? { name, mayUpdate: found.mayUpdate !== false, locale } : null
      } catch (error) {
        // Nobody counts as signed in when the check cannot say who is.
        adminLog(`the sign-in check failed, so the request counts as signed out: ${failure(error)}`)
        return null
      }
    },
  }
}
