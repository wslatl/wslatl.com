import 'server-only'
import type { Locale } from '../../i18n/config'
import { ACCESS_COOKIE, accessSettings, accessUser, usesAccess } from './access'
import { readCookie } from './cookies'
import { readSession, SESSION_COOKIE } from './session'
import { signInSettings, type Env } from './settings'

/**
 * How the kit finds out who sent a request. The app picks one with
 * `admin.auth` in platform.config.mjs:
 *
 * - "password": the kit's shared password, `sharedPassword` below, with its
 *   own sign-in page, sign-in and sign-out routes, and a signed cookie.
 * - "access": WSLATL Access, `accessAuth` below, with the same sign-in page
 *   and routes. Until ACCESS_URL is set, the shared password.
 * - "custom": the app's own check, such as the status site's staff accounts
 *   with 2FA. The app writes an AdminAuth and gives it to createAdmin. It
 *   keeps its own sign-in page and its own sign-in and sign-out routes; the
 *   kit's shell, Updates page and update routes ask its check who is there.
 */

/** What the kit knows of a request when it asks who sent it. */
export type AdminRequest = {
  /** The request's headers. */
  headers: Headers
  /** One of the request's cookies, or undefined. */
  cookie(name: string): string | undefined
}

/** Someone signed in to the admin. */
export type AdminUser = {
  /** Who it is, for the server log and the update request. The shared password's is "admin". */
  name: string
  /** False for an account that may see the Updates page but not install or copy anything. True when left out. */
  mayUpdate?: boolean
  /**
   * The account's own language, for an app that keeps one per account, as
   * the status site does: one of the kit's five codes, 'en', 'es', 'fr',
   * 'de' or 'pt'. It comes before the admin's language cookie. Left out, or
   * any other value, and the cookie decides, then English. The shared
   * password has none.
   */
  locale?: string
}

export interface AdminAuth {
  /** Which kind of check this is. "custom" turns off the kit's own sign-in page and routes. */
  readonly kind: 'password' | 'access' | 'custom'
  /**
   * What keeps this check from working: one sentence each, starting with
   * the setting's name and never holding its value. Empty when it can run.
   * While there is any, every admin page and route answers 404 and the
   * sentences go to the server log. Called on every request.
   */
  problems(env: Env): string[] | Promise<string[]>
  /**
   * Who sent the request, or null when nobody is signed in: no cookie, or
   * one that is wrong, tampered with or expired. Must not throw for a bad
   * cookie. Called on every admin page and route, after problems() is empty.
   */
  user(request: AdminRequest, env: Env): AdminUser | null | Promise<AdminUser | null>
  /**
   * For an app that keeps a language per account: keeps the one picked in
   * the admin's language menu for whoever sent the request, who is signed
   * in. The kit has set the language cookie by then as well. Left out, the
   * menu sets the cookie alone, and an account's own language goes on
   * coming first. A throw is a failed change: the admin says so and the
   * cookie stays as it was.
   */
  saveLocale?(request: AdminRequest, locale: Locale, env: Env): void | Promise<void>
  /** Where someone who is not signed in is sent. /admin/login unless set. */
  readonly signInPath?: string
  /** Where the Sign out button posts, as JSON. /admin/api/logout unless set. */
  readonly signOutPath?: string
}

/** A request as the kit's checks read it, from its headers alone. */
export function adminRequest(headers: Headers): AdminRequest {
  const cookies = headers.get('cookie')
  return { headers, cookie: (name) => readCookie(cookies, name) }
}

/** The kit's one shared password: ADMIN_PASSWORD_HASH and ADMIN_SESSION_SECRET, as npm run admin:hash prints them. */
export const sharedPassword: AdminAuth = Object.freeze({
  kind: 'password' as const,
  problems: (env: Env) => signInSettings(env).problems,
  user(request: AdminRequest, env: Env): AdminUser | null {
    const { keys } = signInSettings(env)
    return keys && readSession(request.cookie(SESSION_COOKIE), keys) ? { name: 'admin' } : null
  },
  signInPath: '/admin/login',
  signOutPath: '/admin/api/logout',
})

/**
 * WSLATL Access once ACCESS_URL is set, and the shared password until then.
 * So an app can take the release that moves it to Access before it is
 * connected, and taking ACCESS_URL out again is the way in while Access is
 * down. It never falls back by itself: with ACCESS_URL set, only Access counts.
 */
export const accessAuth: AdminAuth = Object.freeze({
  get kind() {
    return usesAccess(process.env) ? ('access' as const) : ('password' as const)
  },
  problems: (env: Env) => (usesAccess(env) ? accessSettings(env).problems : sharedPassword.problems(env)),
  user: (request: AdminRequest, env: Env) => (usesAccess(env) ? accessUser(request.cookie(ACCESS_COOKIE), env) : sharedPassword.user(request, env)),
  signInPath: '/admin/login',
  signOutPath: '/admin/api/logout',
})

/**
 * WSLATL Access once ACCESS_URL is set, and the app's own check until then,
 * for an app with its own accounts (admin.auth stays "custom"). Taking
 * ACCESS_URL out again brings the app's own sign-in back; with it set, the
 * app's own never lets anyone in. What keeps the app's own check from running
 * keeps Access from running too: it may be about more than signing in.
 *
 * `person` turns who Access says it is into who they are in the app, such as
 * with the language of their account there, or null to refuse them. It can
 * take updates away from them, and never give them: that is Access's to say.
 */
export function accessOr(own: AdminAuth, person: (user: AdminUser, request: AdminRequest) => AdminUser | null | Promise<AdminUser | null> = (user) => user): AdminAuth {
  return Object.freeze({
    get kind() {
      return usesAccess(process.env) ? ('access' as const) : own.kind
    },
    problems: async (env: Env) => [...(await own.problems(env)), ...(usesAccess(env) ? accessSettings(env).problems : [])],
    async user(request: AdminRequest, env: Env) {
      if (!usesAccess(env)) return own.user(request, env)
      const user = await accessUser(request.cookie(ACCESS_COOKIE), env)
      // A copy: `user` is the answer kept for everyone who asks.
      const theirs = user && (await person({ ...user }, request))
      return theirs && { ...theirs, mayUpdate: user.mayUpdate === true && theirs.mayUpdate !== false }
    },
    ...(own.saveLocale && { saveLocale: own.saveLocale }),
    get signInPath() {
      return usesAccess(process.env) ? '/admin/login' : own.signInPath
    },
    get signOutPath() {
      return usesAccess(process.env) ? '/admin/api/logout' : own.signOutPath
    },
  })
}
