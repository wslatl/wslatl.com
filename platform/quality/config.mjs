import { access } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

/**
 * The numbers every WSLATL website holds, from operations/standards/web.md,
 * section 7. An app may hold itself to tighter ones (quality.config.mjs),
 * never looser.
 */
export const STANDARD = Object.freeze({
  /** Lighthouse category scores, 0 to 1 */
  performance: 0.9,
  accessibility: 1,
  bestPractices: 1,
  seo: 1,
  /** Cumulative layout shift, unitless */
  cls: 0.1,
  /** Largest contentful paint, in milliseconds */
  lcpMs: 2500,
  /** Total blocking time, in milliseconds: the lab stand-in for INP's 200 ms */
  tbtMs: 200,
})

/** The three widths the browser checks run at. */
export const WIDTHS = Object.freeze([
  Object.freeze({ name: 'phone', width: 375, height: 812 }),
  Object.freeze({ name: 'tablet', width: 768, height: 1024 }),
  Object.freeze({ name: 'desktop', width: 1280, height: 800 }),
])

/** The colour schemes axe runs in. */
export const COLOR_SCHEMES = Object.freeze(['dark', 'light'])

/** axe's WCAG 2.1 A and AA rules. */
export const AXE_TAGS = Object.freeze(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'])

/** The impacts that fail the build. Moderate and minor ones are reported only. */
export const AXE_FAILING_IMPACTS = Object.freeze(['serious', 'critical'])

/** The file an app keeps its page list and budget numbers in, at its root. */
export const CONFIG_FILE = 'quality.config.mjs'

/**
 * @typedef {object} QualityPage
 * @property {string} path the address, starting with a slash
 * @property {number} status the status the page answers with
 */

/**
 * @typedef {object} Quality
 * @property {string} base where the built app is served, with no trailing slash
 * @property {QualityPage[]} pages the key pages
 * @property {Record<string, number>} firstLoadJs the most first-load JavaScript, in bytes, each route may have; "*" covers a route not listed
 * @property {number} cls
 * @property {number} lcpMs
 * @property {number} tbtMs
 * @property {number | null} totalByteWeight the most bytes a page may transfer, or null for no limit
 * @property {boolean} performance false leaves Lighthouse's performance score and its timing, layout shift and weight limits out
 * @property {string | null} live the app's public https address, with no trailing slash, for the psi check; null when not set
 * @property {KnownMiss[]} knownMisses pages held to a looser LCP or performance score until they are fixed
 */

/**
 * A key page that misses the standard and is tracked to be fixed. It is held
 * to these numbers instead, so it cannot get worse unnoticed, and every
 * other page stays on the standard. At least one of lcpMs and performance.
 * @typedef {object} KnownMiss
 * @property {string} path one of the key pages
 * @property {number} [lcpMs] the most largest contentful paint this page may take, above the standard's and at most twice it
 * @property {number} [performance] the least performance score, below the standard's and at least 0.5
 * @property {string} reason what is wrong and where it is tracked
 */

/**
 * What an app writes in quality.config.mjs.
 * @typedef {object} QualityInput
 * @property {string} [base] defaults to http://localhost:3100, or QUALITY_URL
 * @property {(string | { path: string, status?: number })[]} pages
 * @property {{ firstLoadJs?: Record<string, number> }} [bundle]
 * @property {string} [live] the public https address of the running app, for the psi check
 * @property {{ cls?: number, lcpMs?: number, tbtMs?: number, totalByteWeight?: number, performance?: boolean, knownMisses?: KnownMiss[] }} [lighthouse] tighter limits than STANDARD, the page weight, performance: false to leave performance to another tool, and known misses
 */

/**
 * Checks an app's settings and fills in the rest. Throws, saying what is
 * wrong, so a typo fails the run instead of quietly checking nothing.
 * @param {unknown} input
 * @param {Record<string, string | undefined>} [env]
 * @returns {Quality}
 */
export function normalizeQuality(input, env = process.env) {
  if (typeof input !== 'object' || input === null) throw new Error(`${CONFIG_FILE} must export an object`)
  const settings = /** @type {QualityInput} */ (input)

  if (!Array.isArray(settings.pages) || settings.pages.length === 0) throw new Error(`${CONFIG_FILE}: pages must list at least one page`)
  const pages = settings.pages.map((entry) => {
    const page = typeof entry === 'string' ? { path: entry, status: 200 } : { path: entry?.path, status: entry?.status ?? 200 }
    if (typeof page.path !== 'string' || !page.path.startsWith('/')) throw new Error(`${CONFIG_FILE}: a page must be an address starting with "/", not ${JSON.stringify(page.path)}`)
    if (!Number.isInteger(page.status)) throw new Error(`${CONFIG_FILE}: the status of ${page.path} must be a whole number`)
    return { path: page.path, status: page.status }
  })
  const paths = pages.map(({ path }) => path)
  const repeated = paths.find((path, index) => paths.indexOf(path) !== index)
  if (repeated) throw new Error(`${CONFIG_FILE}: ${repeated} is listed twice`)

  const base = String(env.QUALITY_URL ?? settings.base ?? 'http://localhost:3100').replace(/\/+$/, '')
  if (!URL.canParse(base)) throw new Error(`${CONFIG_FILE}: the base address ${JSON.stringify(base)} is not a URL`)

  const firstLoadJs = settings.bundle?.firstLoadJs ?? {}
  for (const [route, bytes] of Object.entries(firstLoadJs)) {
    if (!Number.isFinite(bytes) || bytes <= 0) throw new Error(`${CONFIG_FILE}: the budget for ${route} must be a number of bytes above 0`)
  }

  const own = settings.lighthouse ?? {}
  /**
   * @param {'cls' | 'lcpMs' | 'tbtMs'} key
   * @returns {number}
   */
  const limit = (key) => {
    const value = own[key]
    if (value === undefined) return STANDARD[key]
    if (!Number.isFinite(value) || value <= 0) throw new Error(`${CONFIG_FILE}: lighthouse.${key} must be a number above 0`)
    if (value > STANDARD[key]) throw new Error(`${CONFIG_FILE}: lighthouse.${key} is ${value}, looser than the standard's ${STANDARD[key]}. An app may only be stricter.`)
    return value
  }
  const weight = own.totalByteWeight
  if (weight !== undefined && (!Number.isFinite(weight) || weight <= 0)) throw new Error(`${CONFIG_FILE}: lighthouse.totalByteWeight must be a number of bytes above 0`)

  if (own.performance !== undefined && typeof own.performance !== 'boolean') throw new Error(`${CONFIG_FILE}: lighthouse.performance must be true or false`)

  let live = null
  if (settings.live !== undefined) {
    const url = typeof settings.live === 'string' && URL.canParse(settings.live) ? new URL(settings.live) : null
    if (!url || url.protocol !== 'https:') throw new Error(`${CONFIG_FILE}: live must be an https address such as "https://example.com", not ${JSON.stringify(settings.live)}`)
    live = settings.live.replace(/\/+$/, '')
  }

  const knownMisses = (own.knownMisses ?? []).map((miss) => {
    const where = `${CONFIG_FILE}: lighthouse.knownMisses for ${JSON.stringify(miss?.path)}`
    if (!paths.includes(miss?.path)) throw new Error(`${where} is not one of the key pages`)
    if (typeof miss.reason !== 'string' || miss.reason.trim().length < 10) throw new Error(`${where} needs a reason: what is wrong and where it is tracked`)
    if (miss.lcpMs === undefined && miss.performance === undefined) throw new Error(`${where} needs lcpMs, performance or both`)
    if (miss.lcpMs !== undefined && (!Number.isFinite(miss.lcpMs) || miss.lcpMs <= STANDARD.lcpMs || miss.lcpMs > 2 * STANDARD.lcpMs)) {
      throw new Error(`${where}: lcpMs must be above the standard's ${STANDARD.lcpMs} and at most ${2 * STANDARD.lcpMs}`)
    }
    if (miss.performance !== undefined && (!Number.isFinite(miss.performance) || miss.performance >= STANDARD.performance || miss.performance < 0.5)) {
      throw new Error(`${where}: performance must be below the standard's ${STANDARD.performance} and at least 0.5`)
    }
    return { path: miss.path, lcpMs: miss.lcpMs, performance: miss.performance, reason: miss.reason }
  })
  const missed = knownMisses.map(({ path }) => path)
  const twice = missed.find((path, index) => missed.indexOf(path) !== index)
  if (twice) throw new Error(`${CONFIG_FILE}: lighthouse.knownMisses lists ${twice} twice`)

  return { base, pages, firstLoadJs, cls: limit('cls'), lcpMs: limit('lcpMs'), tbtMs: limit('tbtMs'), totalByteWeight: weight ?? null, performance: own.performance ?? true, live, knownMisses }
}

/**
 * The app's settings, read from quality.config.mjs in its root.
 * @param {string} [appRoot]
 * @returns {Promise<Quality>}
 */
export async function loadQuality(appRoot = process.cwd()) {
  const file = join(appRoot, CONFIG_FILE)
  try {
    await access(file)
  } catch {
    throw new Error(`There is no ${CONFIG_FILE} in ${appRoot}. It lists the key pages and the budgets; see quality/README.md.`)
  }
  return normalizeQuality((await import(pathToFileURL(file).href)).default)
}

/**
 * Which browsers run, from QUALITY_BROWSERS (a comma list of chromium,
 * firefox, webkit). In CI, all three. On a developer's machine only
 * Chromium, through the Chrome (or Edge) already installed, so nothing is
 * ever downloaded there: QUALITY_CHANNEL picks "chrome" (the default) or
 * "msedge". In CI Chromium is Playwright's own, which the workflow installs.
 * @param {Record<string, string | undefined>} env
 * @returns {{ browsers: ('chromium' | 'firefox' | 'webkit')[], channel: string | undefined }}
 */
export function browsersFrom(env) {
  const ci = Boolean(env.CI)
  const asked = (env.QUALITY_BROWSERS ?? (ci ? 'chromium,firefox,webkit' : 'chromium')).split(',').map((name) => name.trim())
  const known = /** @type {const} */ (['chromium', 'firefox', 'webkit'])
  const browsers = known.filter((name) => asked.includes(name))
  const unknown = asked.filter((name) => !known.some((k) => k === name))
  if (unknown.length > 0 || browsers.length === 0) throw new Error(`QUALITY_BROWSERS must list chromium, firefox or webkit, not ${asked.join(',')}`)
  return { browsers, channel: env.QUALITY_CHANNEL ?? (ci ? undefined : 'chrome') }
}
