import 'server-only'
import type { Metadata } from 'next'
import { headers } from 'next/headers'
import { notFound, redirect } from 'next/navigation'
import { connection } from 'next/server'
import { createTranslator } from 'next-intl'
import { cache } from 'react'
import { navProblems, type PlatformConfig } from '../config.mjs'
import { appAdminWords } from '../i18n/admin-words'
import { textIn, type Locale, type LocalizedText } from '../i18n/config'
import { adminMessages } from '../i18n/messages'
import { AdminSetupProvider } from './components/admin-setup'
import { AdminShell } from './components/admin-shell'
import { AdminTextProvider } from './components/admin-text'
import { AdminCard } from './components/card'
import { LanguageMenu } from './components/language-menu'
import { AccessSignIn } from './components/access-sign-in'
import { LoginForm } from './components/login-form'
import { Notice } from './components/notice'
import { Logo } from '../components/logo'
import { hidden, linkTo } from './components/tags'
import { Updates } from './components/updates'
import { accessHome } from './server/access'
import type { AdminAuth } from './server/auth'
import { navIn, type NavEntry } from './nav'
import { adminCore, linksIn, type AdminCore, type AdminSettings, type SignedIn } from './server/core'
import { chooseAdminLocale, cookieLocale, requestLocale } from './server/locale'
import { adminLog, bare, checkPostHeaders, checkRead, readPostBody, signInAgain } from './server/request'
import { contentLocaleFor, isKitPage, setPageRequest } from './server/page-language'
import { adminRoutes, type AdminRoutes } from './server/routes'
import type { Env } from './server/settings'
import { adminText } from './server/text'
import { NeedsSettings } from './ui/needs-settings'
import { Page } from './ui/page'

/**
 * One app's admin: its settings and check, its JSON routes, and the pages
 * that need someone signed in, in the admin's language. The ready-made
 * files under pages/ and routes/ are this, made from the app's
 * platform.config.mjs and the shared password (app.ts). An app whose check
 * is its own makes its own once:
 *
 *   export const admin = createAdmin({ config, auth: staffCheck })
 *
 * and its files under app/admin/ use that instead (README.md).
 */
/** What Next gives the sign-in page. */
type SignInProps = { searchParams?: Promise<Record<string, string | string[] | undefined>> }

export type Admin = AdminCore & {
  routes: AdminRoutes
  /**
   * The admin's language for the request being rendered: the signed-in
   * account's own, for an app whose check keeps one, then the admin's
   * language cookie, then English (server/locale.ts).
   */
  locale(): Promise<Locale>
  /**
   * The language the page being rendered is in: the admin's on the kit's
   * own pages and on the app's pages whose words are in it (admin.languages),
   * else English. The kit's own components inside a page take it; the app's
   * words take it too: getTranslations({ locale: await admin.contentLocale(),
   * namespace: 'admin.guides' }).
   */
  contentLocale(): Promise<Locale>
  /**
   * For any page that needs someone signed in, first thing: a 404 while the
   * admin is off, the sign-in page when nobody is signed in, and otherwise
   * who it is and the admin's language. Each page calls it, since moving
   * between pages does not run their layout again.
   *
   * featureOff(name) is for a page that needs one of the app's features
   * (createAdmin's features): null while its settings are right, and the
   * NeedsSettings panel, for the page to return, while they are not.
   */
  signedInPage(): Promise<{ user: SignedIn; settings: AdminSettings; locale: Locale; featureOff: FeatureOff }>
  /**
   * The same for one of the app's own JSON routes that reads (a GET): who
   * it is, or the answer to send instead, in this order: a 404 while the
   * admin is off, whatever is sent; a 403 for a read another site asked for;
   * a 401 when nobody is signed in.
   */
  signedInRoute(request: Request): Promise<{ user: SignedIn; settings: AdminSettings; locale: Locale } | { response: Response }>
  /**
   * The same for one of the app's own JSON routes that takes a POST, in one
   * call and in this order: a 404 while the admin is off, whatever is sent,
   * so a switched-off admin gives nothing away; then a 403 unless it came
   * from a page on this site and a 415 unless it is JSON; then a 401 when
   * nobody is signed in; and only then the body, which must be an object of
   * at most maxBytes (4 KB unless the route says more), else a 413 or 400
   * (checkPost, server/request.ts, in two halves). Hands back the body with
   * who it is. Never call checkPost before it: on its own it answers a
   * malformed request with a 403, 415 or 413 even while the admin is off.
   */
  signedInPost(
    request: Request,
    options?: { maxBytes?: number },
  ): Promise<{ user: SignedIn; settings: AdminSettings; locale: Locale; body: Record<string, unknown> } | { response: Response }>
  /** The header and main area, for a layout around signed-in pages. It checks who is signed in first. */
  SignedInLayout(props: { children: React.ReactNode }): Promise<React.JSX.Element>
  /**
   * The tab title for one of the app's own admin pages, as the kit's pages
   * title theirs: `export const generateMetadata = admin.titled('Guides')`,
   * or with the words in each language, `admin.titled({ en: 'Guides', es: 'Guías', ... })`.
   * While the admin is off it is a 404, so a page never gives away what it
   * would have been called.
   */
  titled(title: LocalizedText): () => Promise<Metadata>
  /** The Updates page, and its tab title. */
  Updates(): Promise<React.JSX.Element>
  updatesMetadata(): Promise<Metadata>
  /** The kit's own sign-in page, for the shared password or for Access, and its tab title. A 404 for an app whose check is its own. */
  SignIn(props?: SignInProps): Promise<React.JSX.Element>
  signInMetadata(): Promise<Metadata>
}

/**
 * What an app's navFor hook is asked: who is signed in, and the server's
 * settings (process.env), so a page can be left out because of either.
 */
export type NavContext = { user: SignedIn; env: Env }

/**
 * A part of the app that needs settings of its own beyond signing in, such
 * as the knowledge base's GitHub settings. While they are missing or wrong,
 * each page that needs the feature shows why, inside the shell, rather than
 * a bare 404 (NeedsSettings), and its JSON routes keep answering 404.
 */
export type AdminFeature = {
  /**
   * What the feature does, in one sentence: a key in the app's admin
   * messages (messages/admin/<locale>.json, which createRequestConfig puts
   * under admin), such as "features.github.label" for "Guides are read and
   * saved through GitHub.". A key the messages do not have is shown as it is.
   */
  label: string
  /**
   * What is wrong with its settings: one sentence for each, by the
   * setting's name and never its value ("GITHUB_TOKEN is not set."), in the
   * language asked for, from the app's own messages. None when all is right.
   * Kept quick: it runs whenever a page that needs the feature is drawn.
   */
  check: (context: { env: Env; locale: Locale }) => readonly string[] | Promise<readonly string[]>
  /** The app's Help topic for these settings, such as "/admin/help/settings#github". */
  help?: string
}

/** null while the feature's settings are right; the NeedsSettings panel for the page to return while they are not. title is the page's own, left out for the sidebar row's. */
export type FeatureOff = (feature: string, title?: string) => Promise<React.JSX.Element | null>

export type CreateAdminOptions = {
  config: PlatformConfig
  auth: AdminAuth | null
  /**
   * The sidebar's pages for one request, when they depend on it: a page
   * left out (Docker, when there is no Docker socket), a count beside one
   * (open incidents). Return the same shapes as admin.nav, with the
   * addition of `badge` on a page. Left out, every request gets
   * admin.nav. It runs on every page, so keep it quick: a count from one
   * indexed query, not a scan. Should it throw, or hand back something that
   * is not a nav, the admin logs why and shows admin.nav instead.
   */
  navFor?: (context: NavContext) => readonly NavEntry[] | Promise<readonly NavEntry[]>
  /** The app's version, at the foot of the sidebar, such as "v1.4.2": text, or a function that gives it. */
  version?: string | (() => string | null | Promise<string | null>)
  /** The parts of the app that need settings of their own, by name, for featureOff (AdminFeature). */
  features?: Readonly<Record<string, AdminFeature>>
}

export function createAdmin({ config, auth, navFor, version, features = {} }: CreateAdminOptions): Admin {
  const core = adminCore(config, auth)
  const { app } = core

  /**
   * Only an app's own check can keep a language per account, and only once
   * the admin is on: its user() is never asked before then. The shared
   * password keeps none, so its admin goes straight to the cookie.
   */
  async function localeFor(requestHeaders: Headers): Promise<Locale> {
    if (auth?.kind !== 'custom') return requestLocale(requestHeaders)
    const user = (await core.settings()) ? await core.user(requestHeaders) : null
    return chooseAdminLocale(user?.locale, cookieLocale(requestHeaders))
  }

  // Once per request, however many of the layouts, pages and titles ask.
  const locale = cache(async () => localeFor(await headers()))

  /** What the page being rendered needs to know about its language, for the kit's components inside it. */
  const pageRequest = (language: Locale) => setPageRequest({ admin: language, languages: app.adminLanguages, wide: app.wide })

  /**
   * The feature's panel while its settings are wrong. Its words are in the
   * page's language, and its check is asked in that language too. A check
   * that throws keeps the page closed, since nobody can say its settings
   * are right; the log says why, and the page says the log has it.
   */
  async function featureOff(name: string, title: string | undefined, content: Locale): Promise<React.JSX.Element | null> {
    const feature = Object.hasOwn(features, name) ? features[name] : undefined
    if (!feature) throw new Error(`featureOff("${name}"): createAdmin was given no feature by that name.`)
    let problems: string[] = []
    let failed = false
    try {
      const found: unknown = await feature.check({ env: process.env, locale: content })
      problems = Array.isArray(found) ? found.filter((problem): problem is string => typeof problem === 'string' && problem.trim() !== '') : []
    } catch (error) {
      failed = true
      adminLog(`the check for the "${name}" feature failed (${error instanceof Error ? error.message : 'no reason given'}), so its pages stay closed.`)
    }
    if (!failed && problems.length === 0) return null
    // The app's own words, as its request config gives them under admin:
    // loose keys, since the kit cannot know the app's messages.
    const words = await appAdminWords(content)
    const translate = createTranslator({ locale: content, messages: (words ?? {}) as never, onError: () => {} }) as unknown as {
      (key: string): string
      has(key: string): boolean
    }
    const about = words && translate.has(feature.label) ? translate(feature.label) : feature.label
    return <NeedsSettings title={title} about={about} problems={problems} help={feature.help} restartHow={app.restartHow} failed={failed} />
  }

  async function signedInPage() {
    // Rendered per request, always: .env is read now, never at build time.
    await connection()
    const settings = await core.settings()
    if (!settings) notFound()
    const requestHeaders = await headers()
    const user = await core.user(requestHeaders)
    if (!user) redirect(core.signInPath)
    const language = chooseAdminLocale(user.locale, cookieLocale(requestHeaders))
    pageRequest(language)
    // The feature's panel is the app's page, so it is in the language the app's words are in.
    const content = contentLocaleFor(language, app.adminLanguages, false)
    return { user, settings, locale: language, featureOff: (name: string, title?: string) => featureOff(name, title, content) }
  }

  /** The pages for this request: the app's navFor, or admin.nav, which is also what stands in for a navFor that fails. */
  async function navForRequest(user: SignedIn): Promise<readonly NavEntry[]> {
    if (!navFor) return app.nav
    try {
      const nav = await navFor({ user, env: process.env })
      const problems = navProblems(nav, { where: 'navFor', badge: true })
      if (problems.length === 0) return nav
      adminLog(`navFor gave a nav the admin cannot show, so admin.nav is shown instead. ${problems.join(' ')}`)
    } catch (error) {
      adminLog(`navFor failed (${error instanceof Error ? error.message : 'no reason given'}), so admin.nav is shown instead.`)
    }
    return app.nav
  }

  const isOn = async () => (await core.settings()) !== null
  /** The kit's own sign-in page: for the shared password, and for Access. */
  const signInOn = async () => core.auth !== null && core.auth.kind !== 'custom' && (await isOn())

  /** A tab title that only exists while the admin is on, so a 404 never says what the page would have been. */
  const titled = (title: LocalizedText | ((t: ReturnType<typeof adminText>) => string), ready: () => Promise<boolean>) => async (): Promise<Metadata> => {
    await connection()
    if (!(await ready())) notFound()
    const language = await locale()
    const t = adminText(language)
    const page = typeof title === 'function' ? title(t) : textIn(title, language)
    return { title: { absolute: t('tabTitle', { page, brand: app.brand }) } }
  }

  return {
    ...core,
    // Read each time, which the spread above would do once.
    get signInPath() {
      return core.signInPath
    },
    get signOutPath() {
      return core.signOutPath
    },
    routes: adminRoutes(core),
    locale,
    async contentLocale() {
      const language = await locale()
      pageRequest(language)
      return contentLocaleFor(language, app.adminLanguages, isKitPage())
    },
    signedInPage,
    titled: (title) => titled(title, isOn),

    async signedInRoute(request) {
      const settings = await core.settings()
      if (!settings) return { response: bare(404) }
      const foreign = checkRead(request, app.url)
      if (foreign) return { response: foreign }
      const user = await core.user(request.headers)
      if (!user) return { response: signInAgain(request) }
      return { user, settings, locale: chooseAdminLocale(user.locale, cookieLocale(request.headers)) }
    },

    async signedInPost(request, options = {}) {
      const settings = await core.settings()
      if (!settings) return { response: bare(404) }
      const refused = checkPostHeaders(request, app.url)
      if (refused) return { response: refused }
      // Who it is before the body, so a signed-out POST costs no body read.
      const user = await core.user(request.headers)
      if (!user) return { response: signInAgain(request) }
      const check = await readPostBody(request, options.maxBytes)
      if (!check.ok) return { response: check.response }
      return { user, settings, locale: chooseAdminLocale(user.locale, cookieLocale(request.headers)), body: check.body }
    },

    async SignedInLayout({ children }) {
      const { user, locale: language } = await signedInPage()
      const pages = navIn(await navForRequest(user), language)
      const shown = typeof version === 'function' ? await version() : version
      // Its own words for its client components, in the language just
      // chosen, whatever the root layout around it chose.
      // And how the app runs, so a setting's restart sentence and the
      // password asked again are worded for it on every page.
      const setup = { restartHow: app.restartHow, signIn: auth?.kind === 'password' ? 'shared' : 'account', signInPath: core.signInPath } as const
      return (
        <AdminTextProvider locale={language} messages={adminMessages(language)}>
          <AdminSetupProvider value={setup}>
            <AdminShell
              brand={app.brand}
              name={app.name}
              nav={pages}
              version={shown}
              wide={app.wide}
              signOutPath={core.signOutPath}
              signInPath={auth?.kind === 'access' ? `${core.signInPath}?signed-out=1` : core.signInPath}
              locale={language}
            >
              {children}
            </AdminShell>
          </AdminSetupProvider>
        </AdminTextProvider>
      )
    },

    async Updates() {
      const { user, settings, locale: language } = await signedInPage()
      // The reasons in the admin's language; the log has them in English.
      const updatesOff = settings.github ? [] : core.updatesOffIn(language)
      return (
        <Page source="kit">
          <Updates
            github={settings.github}
            updatesOff={updatesOff}
            mayUpdate={user.mayUpdate}
            links={linksIn(app.updateLinks, language)}
            locale={language}
          />
        </Page>
      )
    },
    updatesMetadata: titled((t) => t('updates.title'), isOn),

    async SignIn({ searchParams } = {}) {
      await connection()
      if (!(await signInOn())) notFound()
      if (await core.user(await headers())) redirect('/admin')
      const language = await locale()
      const t = adminText(language)
      const access = core.auth?.kind === 'access'
      const asked = access ? await searchParams : undefined
      const problem = asked?.problem === 'denied' || asked?.problem === 'failed' ? asked.problem : null
      // The mark once, on the card's solid surface, with the gradient only
      // as the bar along the card's top edge.
      return (
        <AdminCard>
          <div className="flex items-center gap-3">
            <Logo />
            <h1 className="text-xl font-semibold tracking-tight">
              {t.rich('heading', { brand: app.brand, hidden })}
            </h1>
          </div>
          <p className="mt-3 text-sm text-muted-foreground">{app.signInText === null ? t('signIn.text') : textIn(app.signInText, language)}</p>
          {access ? (
            <>
              {problem && (
                <div role="alert" className="mt-6">
                  <Notice tone="danger" title={t(`signIn.access.${problem}.title`)}>
                    {t(`signIn.access.${problem}.detail`)}
                  </Notice>
                </div>
              )}
              {!problem && asked?.['signed-out'] && (
                <output className="mt-6 block">
                  <Notice tone="info" title={t('signIn.access.signedOut.title')}>
                    {t.rich('signIn.access.signedOut.detail', { link: linkTo(accessHome(process.env) ?? '/') })}
                  </Notice>
                </output>
              )}
              <AccessSignIn auto={!problem && !asked?.['signed-out']} label={t('signIn.access.submit')} />
            </>
          ) : (
            <LoginForm />
          )}
          <LanguageMenu variant="row" className="mt-6 border-t pt-4" />
        </AdminCard>
      )
    },
    signInMetadata: titled((t) => t('signIn.title'), signInOn),
  }
}
