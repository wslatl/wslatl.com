#!/usr/bin/env node
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { loadQuality } from './config.mjs'

/** Where Next writes what each route loads first, relative to the app. */
export const STATS_FILE = '.next/diagnostics/route-bundle-stats.json'

/**
 * @typedef {object} RouteSize
 * @property {string} route the route as Next names it, such as "/[locale]/pricing"
 * @property {number} bytes first-load JavaScript, uncompressed
 */

/**
 * The routes in Next's route-bundle-stats.json. Next 16 writes it in
 * .next/diagnostics/ on every build; the build's own table no longer shows
 * first-load sizes.
 * @param {string} text
 * @returns {RouteSize[]}
 */
export function parseRouteStats(text) {
  let data
  try {
    data = JSON.parse(text)
  } catch {
    throw new Error(`${STATS_FILE} is not JSON`)
  }
  if (!Array.isArray(data)) throw new Error(`${STATS_FILE} is not a list of routes`)
  return data.map((entry, index) => {
    if (typeof entry?.route !== 'string' || !Number.isFinite(entry?.firstLoadUncompressedJsBytes)) {
      throw new Error(`${STATS_FILE}: entry ${index} has no route or no firstLoadUncompressedJsBytes`)
    }
    return { route: entry.route, bytes: entry.firstLoadUncompressedJsBytes }
  })
}

/**
 * @typedef {object} BundleRow
 * @property {string} route
 * @property {number | null} bytes null for a budgeted route the build did not produce
 * @property {number | null} budget null for a route with no budget at all
 * @property {boolean} ok
 */

/**
 * Holds each route to its budget. A route counts under its own number, or
 * under "*" when it has none; a route with neither, and a budgeted route the
 * build no longer has, fail too, so a renamed page cannot drop out of the
 * check without anyone noticing.
 * @param {RouteSize[]} routes
 * @param {Record<string, number>} budgets
 * @returns {{ rows: BundleRow[], failed: boolean }}
 */
export function checkBundles(routes, budgets) {
  /** @type {BundleRow[]} */
  const rows = routes.map(({ route, bytes }) => {
    const budget = budgets[route] ?? budgets['*'] ?? null
    return { route, bytes, budget, ok: budget !== null && bytes <= budget }
  })
  const built = new Set(routes.map(({ route }) => route))
  for (const route of Object.keys(budgets)) {
    if (route !== '*' && !built.has(route)) rows.push({ route, bytes: null, budget: budgets[route], ok: false })
  }
  rows.sort((a, b) => Number(a.ok) - Number(b.ok) || a.route.localeCompare(b.route))
  return { rows, failed: rows.some((row) => !row.ok) }
}

/** @param {number | null} bytes */
const kb = (bytes) => (bytes === null ? 'n/a' : `${(bytes / 1000).toFixed(1)} kB`)

/**
 * The result as a Markdown table, for the job summary.
 * @param {{ rows: BundleRow[], failed: boolean }} result
 * @returns {string}
 */
export function bundleReport({ rows, failed }) {
  const lines = [
    '## Bundle budgets: first-load JavaScript per route',
    '',
    failed ? '**A route is over its budget, has none, or is missing from the build.**' : 'Every route is within its budget.',
    '',
    '| Route | First load | Budget | Result |',
    '| --- | --- | --- | --- |',
  ]
  for (const { route, bytes, budget, ok } of rows) {
    const note = ok ? 'ok' : bytes === null ? 'not in the build' : budget === null ? 'no budget' : `over by ${kb(bytes - budget)}`
    lines.push(`| \`${route}\` | ${kb(bytes)} | ${kb(budget)} | ${note} |`)
  }
  return `${lines.join('\n')}\n`
}

/**
 * Reads the app's last build and holds it to the app's budgets.
 * @param {string} [appRoot]
 * @returns {Promise<{ rows: BundleRow[], failed: boolean }>}
 */
export async function runBundleCheck(appRoot = process.cwd()) {
  const quality = await loadQuality(appRoot)
  let text
  try {
    text = await readFile(join(appRoot, ...STATS_FILE.split('/')), 'utf8')
  } catch {
    throw new Error(`There is no ${STATS_FILE} in ${appRoot}. Run the build first.`)
  }
  return checkBundles(parseRouteStats(text), quality.firstLoadJs)
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await runBundleCheck()
    console.log(bundleReport(result))
    process.exit(result.failed ? 1 : 0)
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exit(1)
  }
}
