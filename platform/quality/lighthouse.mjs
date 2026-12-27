#!/usr/bin/env node
import { spawn } from 'node:child_process'
import { existsSync } from 'node:fs'
import { mkdtemp, rm, writeFile } from 'node:fs/promises'
import { createRequire } from 'node:module'
import { tmpdir } from 'node:os'
import { dirname, join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { loadQuality, STANDARD } from './config.mjs'

export const PRESETS = Object.freeze(['mobile', 'desktop'])

/**
 * The Lighthouse CI settings for one preset: every key page, three runs each,
 * and the standard's thresholds as errors (a miss fails the build, it does
 * not warn). Chrome is always headless: lhci adds --headless=new itself
 * unless `headful` is set, and the flag is passed here too. The flags go in
 * the config file, so no shell ever splits them (on the command line,
 * unquoted --chrome-flags="--headless=new --no-sandbox" loses all but the
 * last flag and a Chrome window opens).
 * @param {import('./config.mjs').Quality} quality
 * @param {'mobile' | 'desktop'} preset
 * @param {{ ci?: boolean }} [options] ci adds --no-sandbox, which a runner's Chrome needs
 */
export function lhciConfig(quality, preset, { ci = false } = {}) {
  /** @type {Record<string, [string, Record<string, number>]>} */
  const assertions = {
    'categories:performance': ['error', { minScore: STANDARD.performance }],
    'categories:accessibility': ['error', { minScore: STANDARD.accessibility }],
    'categories:best-practices': ['error', { minScore: STANDARD.bestPractices }],
    'categories:seo': ['error', { minScore: STANDARD.seo }],
    'largest-contentful-paint': ['error', { maxNumericValue: quality.lcpMs }],
    'cumulative-layout-shift': ['error', { maxNumericValue: quality.cls }],
    'total-blocking-time': ['error', { maxNumericValue: quality.tbtMs }],
  }
  if (quality.totalByteWeight !== null) assertions['total-byte-weight'] = ['error', { maxNumericValue: quality.totalByteWeight }]
  // An app that measures performance elsewhere keeps only the three scores.
  if (!quality.performance) {
    for (const name of ['categories:performance', 'largest-contentful-paint', 'cumulative-layout-shift', 'total-blocking-time', 'total-byte-weight']) delete assertions[name]
  }

  // A known miss holds its page to a looser LCP or score; every other page keeps the standard.
  /** @param {string} path */
  const exactly = (path) => `^${`${quality.base}${path}`.replaceAll(/[.*+?^${}()|[\]\\]/g, String.raw`\$&`)}$`
  const misses = quality.knownMisses
  const assert =
    misses.length === 0
      ? { aggregationMethod: 'median-run', assertions }
      : {
          assertMatrix: [
            { matchingUrlPattern: `^(?!${misses.map(({ path }) => exactly(path).slice(1)).join('|')})`, aggregationMethod: 'median-run', assertions },
            ...misses.map((miss) => {
              const own = { ...assertions }
              if (miss.performance !== undefined && own['categories:performance']) own['categories:performance'] = ['error', { minScore: miss.performance }]
              if (miss.lcpMs !== undefined && own['largest-contentful-paint']) own['largest-contentful-paint'] = ['error', { maxNumericValue: miss.lcpMs }]
              return { matchingUrlPattern: exactly(miss.path), aggregationMethod: 'median-run', assertions: own }
            }),
          ],
        }

  return {
    ci: {
      collect: {
        url: quality.pages.map(({ path }) => `${quality.base}${path}`),
        numberOfRuns: 3,
        headful: false,
        settings: {
          // Mobile is Lighthouse's own default (a phone, slow 4G); desktop is its preset.
          ...(preset === 'desktop' ? { preset: 'desktop' } : {}),
          chromeFlags: ci ? '--headless=new --no-sandbox' : '--headless=new',
        },
      },
      // The median run of three, not the best one: a page that is only
      // sometimes fast enough is not fast enough.
      assert,
      upload: { target: 'filesystem', outputDir: `lighthouse-reports/${preset}` },
    },
  }
}

/**
 * Where Lighthouse should find Chrome. CHROME_PATH as set wins. Otherwise
 * Playwright's own Chromium, which the gate installs anyway, so a runner with
 * no system Chrome (a self-hosted one) still has a browser for Lighthouse.
 * Undefined leaves chrome-launcher to look for a system Chrome itself.
 * @param {NodeRequire} require resolves from the app's folder
 * @returns {string | undefined}
 */
function chromePath(require) {
  if (process.env.CHROME_PATH) return process.env.CHROME_PATH
  for (const name of ['@playwright/test', 'playwright-core']) {
    try {
      const { chromium } = /** @type {{ chromium: { executablePath(): string } }} */ (require(name))
      const path = chromium.executablePath()
      if (path && existsSync(path)) return path
    } catch {
      // Not installed here, or its browser isn't: try the next.
    }
  }
  return undefined
}

/**
 * Runs lhci's autorun with a config file, in the app's folder.
 * @param {object} config
 * @param {string} name used for the temporary file
 * @returns {Promise<number>} the exit code
 */
async function autorun(config, name) {
  const require = createRequire(join(process.cwd(), 'package.json'))
  const packageFile = require.resolve('@lhci/cli/package.json')
  const bin = /** @type {{ bin: Record<string, string> }} */ (require('@lhci/cli/package.json')).bin.lhci
  const cli = join(dirname(packageFile), bin)
  const folder = await mkdtemp(join(tmpdir(), 'quality-lhci-'))
  try {
    const file = join(folder, `${name}.json`)
    await writeFile(file, JSON.stringify(config, null, 2))
    return await new Promise((resolve, reject) => {
      // No shell: the arguments reach lhci exactly as they are here.
      const chrome = chromePath(require)
      const env = chrome ? { ...process.env, CHROME_PATH: chrome } : process.env
      const child = spawn(process.execPath, [cli, 'autorun', `--config=${file}`], { stdio: 'inherit', env })
      child.on('error', reject)
      child.on('close', (code) => resolve(code ?? 1))
    })
  } finally {
    await rm(folder, { recursive: true, force: true })
  }
}

/**
 * Runs one preset, and once more when it failed before lhci judged any page:
 * Chrome sometimes records no trace on a busy runner (NO_NAVSTART), and lhci
 * stops once a run has crashed three times. It writes its results file only
 * once it has judged the pages, so a missed score or budget is never retried.
 * @param {() => Promise<number>} run gives lhci's exit code
 * @param {string} [appRoot]
 * @returns {Promise<number>}
 */
export async function retryCrash(run, appRoot = process.cwd()) {
  const judged = join(appRoot, '.lighthouseci', 'assertion-results.json')
  await rm(judged, { force: true })
  const code = await run()
  if (code === 0 || existsSync(judged)) return code
  console.error('\nLighthouse stopped before it judged any page. Trying this preset once more.\n')
  return run()
}

/**
 * The presets to run: --preset=mobile or --preset=desktop, else both.
 * @param {string[]} args
 * @returns {('mobile' | 'desktop')[]}
 */
export function presetsFrom(args) {
  const asked = args.find((arg) => arg.startsWith('--preset='))?.slice('--preset='.length)
  if (asked === undefined) return ['mobile', 'desktop']
  if (asked !== 'mobile' && asked !== 'desktop') throw new Error(`--preset must be mobile or desktop, not ${asked}`)
  return [asked]
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const quality = await loadQuality()
    let failed = false
    for (const preset of presetsFrom(process.argv.slice(2))) {
      console.log(`\nLighthouse, ${preset} preset, ${quality.pages.length} pages\n`)
      const code = await retryCrash(() => autorun(lhciConfig(quality, preset, { ci: Boolean(process.env.CI) }), preset))
      if (code !== 0) failed = true
    }
    process.exit(failed ? 1 : 0)
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exit(1)
  }
}
