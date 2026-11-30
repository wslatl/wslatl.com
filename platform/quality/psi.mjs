#!/usr/bin/env node
import { pathToFileURL } from 'node:url'
import { loadQuality, STANDARD } from './config.mjs'

export const STRATEGIES = Object.freeze(['mobile', 'desktop'])

const ENDPOINT = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed'
const TIMEOUT_MS = 120_000
const PAUSE_MS = 1000
const RETRIES = 3

/**
 * @typedef {object} Lab
 * @property {number | null} score performance, 0 to 1
 * @property {number | null} lcpMs
 * @property {number | null} cls
 * @property {number | null} tbtMs
 */

/**
 * @typedef {object} Field
 * @property {number | null} lcpMs 75th percentile
 * @property {string | null} lcpCategory FAST, AVERAGE or SLOW
 * @property {number | null} cls 75th percentile
 * @property {string | null} clsCategory
 */

/** @param {unknown} value */
const number = (value) => (typeof value === 'number' && Number.isFinite(value) ? value : null)
/** @param {unknown} value */
const text = (value) => (typeof value === 'string' ? value : null)

/**
 * The numbers in one PageSpeed Insights response. A value Google left out is
 * null, never 0, so a missing audit cannot pass. The field data (Chrome's
 * real-user figures) is null when Google has too few visits to report it.
 * @param {any} response the parsed JSON
 * @returns {{ lab: Lab, field: Field | null }}
 */
export function parsePsi(response) {
  const lighthouse = response?.lighthouseResult
  const audit = (/** @type {string} */ id) => number(lighthouse?.audits?.[id]?.numericValue)
  const lab = {
    score: number(lighthouse?.categories?.performance?.score),
    lcpMs: audit('largest-contentful-paint'),
    cls: audit('cumulative-layout-shift'),
    tbtMs: audit('total-blocking-time'),
  }
  const metrics = response?.loadingExperience?.metrics
  const lcp = metrics?.LARGEST_CONTENTFUL_PAINT_MS
  const cls = metrics?.CUMULATIVE_LAYOUT_SHIFT_SCORE
  /** @type {Field | null} */
  let field = null
  if (lcp || cls) {
    // CrUX reports layout shift multiplied by 100.
    const shift = number(cls?.percentile)
    field = { lcpMs: number(lcp?.percentile), lcpCategory: text(lcp?.category), cls: shift === null ? null : shift / 100, clsCategory: text(cls?.category) }
  }
  return { lab, field }
}

/**
 * The limits a page is held to: the app's own (the standard's, or tighter),
 * except where the page has a known miss.
 * @param {import('./config.mjs').Quality} quality
 * @param {string} path
 */
export function limitsFor(quality, path) {
  const miss = quality.knownMisses.find((entry) => entry.path === path)
  return {
    performance: miss?.performance ?? STANDARD.performance,
    lcpMs: miss?.lcpMs ?? quality.lcpMs,
    cls: quality.cls,
    tbtMs: quality.tbtMs,
    known: miss !== undefined,
  }
}

/**
 * Holds the lab values to the limits. Field data is never judged.
 * @param {Lab} lab
 * @param {{ performance: number, lcpMs: number, cls: number, tbtMs: number }} limits
 * @returns {string[]} what is wrong, empty when the page passes
 */
export function judgePsi(lab, limits) {
  /** @type {string[]} */
  const problems = []
  if (lab.score === null) problems.push('no performance score in the response')
  else if (lab.score < limits.performance) problems.push(`score ${Math.round(lab.score * 100)}, needs ${Math.round(limits.performance * 100)}`)
  if (lab.lcpMs === null) problems.push('no LCP in the response')
  else if (lab.lcpMs > limits.lcpMs) problems.push(`LCP ${Math.round(lab.lcpMs)} ms, limit ${limits.lcpMs} ms`)
  if (lab.cls === null) problems.push('no CLS in the response')
  else if (lab.cls > limits.cls) problems.push(`CLS ${lab.cls.toFixed(3)}, limit ${limits.cls}`)
  if (lab.tbtMs === null) problems.push('no TBT in the response')
  else if (lab.tbtMs > limits.tbtMs) problems.push(`TBT ${Math.round(lab.tbtMs)} ms, limit ${limits.tbtMs} ms`)
  return problems
}

/**
 * @typedef {object} PsiRow
 * @property {string} path
 * @property {'mobile' | 'desktop'} strategy
 * @property {{ lab: Lab, field: Field | null } | null} data null when the request never gave a result
 * @property {string[]} problems
 * @property {boolean} known the page is held to a known miss
 * @property {boolean} ok
 */

/**
 * @param {string} path
 * @param {'mobile' | 'desktop'} strategy
 * @param {{ lab: Lab, field: Field | null } | null} data
 * @param {import('./config.mjs').Quality} quality
 * @param {string} [failure] why there is no data
 * @returns {PsiRow}
 */
export function psiRow(path, strategy, data, quality, failure = 'no result') {
  const limits = limitsFor(quality, path)
  const problems = data ? judgePsi(data.lab, limits) : [failure]
  return { path, strategy, data, problems, known: limits.known, ok: problems.length === 0 }
}

/** @param {number | null} value @param {(n: number) => string} format */
const show = (value, format) => (value === null ? 'n/a' : format(value))
/** @param {string | null} category */
const word = (category) => (category ? ` (${category.toLowerCase()})` : '')

/**
 * The rows as a Markdown table, for the job summary.
 * @param {PsiRow[]} rows
 * @returns {string}
 */
export function psiReport(rows) {
  const failed = rows.some((row) => !row.ok)
  const lines = [
    '## PageSpeed Insights: the live site',
    '',
    failed ? '**A page misses the standard, or has no result.**' : 'Every page is within the standard.',
    '',
    'Score, LCP, CLS and TBT are lab values from Google. Field LCP is real visitors (Chrome UX Report, 75th percentile) and is shown for information only.',
    '',
    '| Page | Strategy | Score | LCP | CLS | TBT | Field LCP | Result |',
    '| --- | --- | --- | --- | --- | --- | --- | --- |',
  ]
  for (const { path, strategy, data, problems, known, ok } of rows) {
    const lab = data?.lab
    const field = data?.field
    const fieldLcp = field?.lcpMs == null ? 'n/a' : `${Math.round(field.lcpMs)} ms${word(field.lcpCategory)}`
    const result = ok ? (known ? 'ok (known miss)' : 'ok') : problems.join('; ')
    lines.push(
      `| \`${path}\` | ${strategy} | ${show(lab?.score ?? null, (n) => String(Math.round(n * 100)))} | ${show(lab?.lcpMs ?? null, (n) => `${Math.round(n)} ms`)} | ${show(lab?.cls ?? null, (n) => n.toFixed(3))} | ${show(lab?.tbtMs ?? null, (n) => `${Math.round(n)} ms`)} | ${fieldLcp} | ${result} |`,
    )
  }
  return `${lines.join('\n')}\n`
}

/**
 * One PageSpeed Insights request, retried on 429 and 5xx. The key is only in
 * the request address; every message built here names the page and the
 * strategy, never the address.
 * @param {string} page the full address being measured
 * @param {'mobile' | 'desktop'} strategy
 * @param {{ key?: string, fetch?: typeof fetch, sleep?: (ms: number) => Promise<void>, timeoutMs?: number, retries?: number, backoffMs?: number }} [options]
 * @returns {Promise<any>} the parsed JSON
 */
export async function fetchPsi(page, strategy, options = {}) {
  const { key, fetch: get = fetch, sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms)), timeoutMs = TIMEOUT_MS, retries = RETRIES, backoffMs = 2000 } = options
  const query = new URLSearchParams({ url: page, strategy, category: 'performance' })
  if (key) query.set('key', key)
  const what = `PageSpeed Insights for ${page} (${strategy})`
  let reason = ''
  for (let attempt = 0; attempt <= retries; attempt++) {
    if (attempt > 0) await sleep(backoffMs * 2 ** (attempt - 1))
    try {
      const response = await get(`${ENDPOINT}?${query}`, { signal: AbortSignal.timeout(timeoutMs) })
      if (response.ok) return await response.json()
      reason = `answered ${response.status}`
      if (response.status !== 429 && response.status < 500) throw new Error(`${what} ${reason}`)
    } catch (error) {
      if (error instanceof Error && error.message.startsWith(what)) throw error
      // Only the error's name: its message or cause can carry the request address.
      reason = error instanceof Error && error.name === 'TimeoutError' ? `timed out after ${timeoutMs / 1000} s` : 'could not be reached'
    }
  }
  throw new Error(`${what} ${reason}, after ${retries + 1} tries`)
}

/**
 * @param {string[]} args
 * @returns {('mobile' | 'desktop')[]}
 */
export function strategiesFrom(args) {
  const asked = args.find((arg) => arg.startsWith('--strategy='))?.slice('--strategy='.length)
  if (asked === undefined) return ['mobile', 'desktop']
  if (asked !== 'mobile' && asked !== 'desktop') throw new Error(`--strategy must be mobile or desktop, not ${asked}`)
  return [asked]
}

/**
 * Measures every key page that answers 200, one request at a time.
 * @param {import('./config.mjs').Quality} quality
 * @param {('mobile' | 'desktop')[]} strategies
 * @param {Parameters<typeof fetchPsi>[2]} [options]
 * @returns {Promise<PsiRow[]>}
 */
export async function runPsiCheck(quality, strategies, options = {}) {
  if (!quality.live) throw new Error('quality.config.mjs has no live address. Set live to the public https address of the app, such as "https://example.com".')
  const sleep = options?.sleep ?? ((/** @type {number} */ ms) => new Promise((resolve) => setTimeout(resolve, ms)))
  /** @type {PsiRow[]} */
  const rows = []
  let first = true
  for (const { path } of quality.pages.filter((page) => page.status === 200)) {
    for (const strategy of strategies) {
      if (!first) await sleep(PAUSE_MS)
      first = false
      try {
        rows.push(psiRow(path, strategy, parsePsi(await fetchPsi(`${quality.live}${path}`, strategy, options)), quality))
      } catch (error) {
        rows.push(psiRow(path, strategy, null, quality, `no result: ${error instanceof Error ? error.message : 'request failed'}`))
      }
    }
  }
  return rows
}

/**
 * The note for a run without PSI_API_KEY, or '' when it is set. Keyless
 * requests share one quota that is used up, so such a run is skipped, not
 * failed: CI stays green until the secret is added.
 * @param {Record<string, string | undefined>} [env]
 */
export function skipNote(env = process.env) {
  return env.PSI_API_KEY ? '' : 'No PSI_API_KEY, skipped: PageSpeed Insights answers keyless requests with 429. Add the key as a secret to measure the live site (quality/README.md, "The key").'
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const skipped = skipNote()
  if (skipped) {
    console.log(skipped)
    process.exit(0)
  }
  try {
    const quality = await loadQuality()
    const rows = await runPsiCheck(quality, strategiesFrom(process.argv.slice(2)), { key: process.env.PSI_API_KEY || undefined })
    console.log(psiReport(rows))
    process.exit(rows.some((row) => !row.ok) ? 1 : 0)
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exit(1)
  }
}
