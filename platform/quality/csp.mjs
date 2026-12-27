#!/usr/bin/env node
// The release check for plain-http.mjs: the built app's public pages must send
// a Content-Security-Policy with upgrade-insecure-requests. It has no exception
// of its own: a build that both variables reached would also have them set for
// its check, so the check refuses to run where they are set instead.
import http from 'node:http'
import https from 'node:https'
import { pathToFileURL } from 'node:url'
import { loadQuality } from './config.mjs'
import { isUpgrade, plainHttp } from './plain-http.mjs'

/**
 * What is wrong with one Content-Security-Policy, or '' when nothing is.
 * @param {string | null | undefined} policy the header's value
 */
export function upgradeProblem(policy) {
  if (!policy) return 'sends no Content-Security-Policy'
  return policy.split(/[;,]/).some(isUpgrade) ? '' : 'sends a Content-Security-Policy without upgrade-insecure-requests'
}

/**
 * The policy a browser gets when it opens the page. Not with fetch, which
 * always says it is a page's own request, and those get another policy
 * (../csp/pages.ts).
 * @param {string} address
 * @returns {Promise<string | undefined>}
 */
function openedPolicy(address) {
  return new Promise((resolve, reject) => {
    const { get } = address.startsWith('https:') ? https : http
    const asked = get(address, { headers: { 'sec-fetch-mode': 'navigate' }, timeout: 30_000 }, (response) => {
      response.resume()
      resolve(response.headers['content-security-policy']?.toString())
    })
    asked.on('timeout', () => asked.destroy(new Error(`${address} did not answer in 30 seconds.`))).on('error', reject)
  })
}

/**
 * Opens each key page and lists the ones whose policy lacks the directive.
 * Throws in the plain-HTTP browser job, whose build leaves it out on purpose.
 * @param {string} [appRoot]
 * @param {Record<string, string | undefined>} [env]
 * @returns {Promise<string[]>} one line per failing page
 */
export async function runCspCheck(appRoot = process.cwd(), env = process.env) {
  if (plainHttp(env)) {
    throw new Error('The csp check does not run in GitHub Actions with QUALITY_PLAIN_HTTP=1: that build leaves the directive out on purpose. Run it in the release or security job, which must not set QUALITY_PLAIN_HTTP.')
  }
  const { base, pages } = await loadQuality(appRoot)
  /** @type {string[]} */
  const failures = []
  for (const { path } of pages) {
    const problem = upgradeProblem(await openedPolicy(`${base}${path}`))
    if (problem) failures.push(`${path} ${problem}`)
  }
  return failures
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const failures = await runCspCheck()
    for (const line of failures) console.error(line)
    if (failures.length === 0) console.log('Every key page sends upgrade-insecure-requests.')
    process.exit(failures.length > 0 ? 1 : 0)
  } catch (error) {
    console.error(error instanceof Error ? error.message : String(error))
    process.exit(1)
  }
}
