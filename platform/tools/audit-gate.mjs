#!/usr/bin/env node
import { execFile } from 'node:child_process'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

/**
 * The rule for every app: no release ships with a high or critical npm
 * advisory. Runs `npm audit --json` on a folder's lockfile, prints one line
 * per high or critical advisory and a summary, and exits 1 on any of them.
 * If npm cannot audit (no network, a registry error, npm missing) it exits
 * 1 as well and says why: an audit that did not run is not a pass.
 *
 *   node platform/tools/audit-gate.mjs [--omit=dev] [--dir test-app]
 */

const blocking = new Set(['high', 'critical'])

/**
 * The advisories behind a package. A package that is only vulnerable
 * through another one lists that package by name in `via`, so follow it.
 * @param {Record<string, any>} vulnerabilities
 * @param {string} name
 * @param {Set<string>} [seen]
 * @returns {{ title: string, range: string }[]}
 */
function advisoriesOf(vulnerabilities, name, seen = new Set()) {
  if (seen.has(name)) return []
  seen.add(name)
  /** @type {{ title: string, range: string }[]} */
  const found = []
  for (const via of vulnerabilities[name]?.via ?? []) {
    if (typeof via === 'string') found.push(...advisoriesOf(vulnerabilities, via, seen))
    else if (via?.title) found.push({ title: via.title, range: via.range ?? '' })
  }
  return found
}

/**
 * Reads the JSON of `npm audit --json` (npm 10).
 * @param {any} report
 * @returns {{ lines: string[], summary: string, failed: boolean }}
 */
export function judge(report) {
  if (report?.error || (!report?.metadata?.vulnerabilities && !report?.vulnerabilities)) {
    const reason = [report?.error?.summary ?? report?.message, report?.error?.detail].filter(Boolean).join(' ')
    return { lines: [], summary: `npm audit could not run: ${reason || 'its answer had no audit in it'}`, failed: true }
  }
  const counts = report.metadata?.vulnerabilities ?? {}
  /** @type {string[]} */
  const lines = []
  for (const [name, entry] of Object.entries(/** @type {Record<string, any>} */ (report.vulnerabilities ?? {}))) {
    if (!blocking.has(entry.severity)) continue
    const advisories = advisoriesOf(report.vulnerabilities, name)
    const title = [...new Set(advisories.map((a) => a.title))].join('; ') || 'no title given'
    const range = [...new Set(advisories.map((a) => a.range).filter(Boolean))].join(' || ') || entry.range
    const fix = entry.fixAvailable
    const fixed =
      fix && typeof fix === 'object'
        ? `fixed by ${fix.name}@${fix.version}${fix.isSemVerMajor ? ' (major)' : ''}`
        : fix === true
          ? 'fixed by npm audit fix'
          : 'no fix from npm yet'
    lines.push(`${entry.severity.toUpperCase()}: ${name}: ${title} (vulnerable ${range}; ${fixed})`)
  }
  const { critical = 0, high = 0, moderate = 0, low = 0 } = counts
  // The count npm gives and the lines above should agree; trust whichever is larger.
  const failed = critical + high > 0 || lines.length > 0
  return {
    lines,
    summary: `${critical} critical, ${high} high, ${moderate} moderate, ${low} low.${failed ? ' This release is blocked.' : ''}`,
    failed,
  }
}

/**
 * @param {string[]} args
 * @param {string} cwd
 * @returns {Promise<string>} what npm printed on stdout, or throws with the reason
 */
function npmAudit(args, cwd) {
  return new Promise((resolvePromise, reject) => {
    // npm is npm.cmd on Windows, which execFile only starts through a shell.
    execFile('npm', ['audit', '--json', ...args], { cwd, maxBuffer: 64 * 1024 * 1024, shell: process.platform === 'win32' }, (error, stdout) => {
      // npm exits 1 when it finds advisories, still printing the report.
      if (stdout.trim()) resolvePromise(stdout)
      else reject(error ?? new Error('npm printed nothing'))
    })
  })
}

/**
 * @param {string[]} argv
 * @param {(args: string[], cwd: string) => Promise<string>} [run]
 * @returns {Promise<number>} the exit code
 */
export async function main(argv, run = npmAudit) {
  const args = []
  let dir = '.'
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--omit=dev') args.push('--omit=dev')
    else if (argv[i] === '--dir' && argv[i + 1]) dir = argv[++i]
    else {
      console.error(`Unknown option ${argv[i]}. Use --omit=dev and --dir <folder>.`)
      return 1
    }
  }
  let result
  try {
    result = judge(JSON.parse(await run(args, resolve(dir))))
  } catch (error) {
    result = { lines: [], summary: `npm audit could not run: ${error instanceof Error ? error.message : error}`, failed: true }
  }
  for (const line of result.lines) console.error(line)
  ;(result.failed ? console.error : console.log)(`Audit gate (${dir}): ${result.summary}`)
  return result.failed ? 1 : 0
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main(process.argv.slice(2)).then((code) => {
    process.exitCode = code
  })
}
