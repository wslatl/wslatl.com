#!/usr/bin/env node
import { spawn } from 'node:child_process'
import { createRequire } from 'node:module'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'

/**
 * The command for each check, as node arguments. Run from the app's root.
 * Browsers are Playwright's own; every one runs headless.
 * @param {string} here this folder
 * @param {string} playwrightCli the path of Playwright's command line
 * @returns {Record<string, string[]>}
 */
export function commands(here, playwrightCli) {
  const config = join(here, 'playwright.config.mjs')
  return {
    lighthouse: [join(here, 'lighthouse.mjs')],
    bundle: [join(here, 'bundle.mjs')],
    csp: [join(here, 'csp.mjs')],
    psi: [join(here, 'psi.mjs')],
    browsers: [playwrightCli, 'test', '-c', config, '--grep-invert', '@axe'],
    axe: [playwrightCli, 'test', '-c', config, '--grep', '@axe'],
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [check, ...rest] = process.argv.slice(2)
  const require = createRequire(join(process.cwd(), 'package.json'))
  let cli = ''
  try {
    cli = require.resolve('@playwright/test/cli')
  } catch {
    // Only the browser checks need it, and they say so below.
  }
  const all = commands(import.meta.dirname, cli)
  const command = check === undefined ? undefined : all[check]
  if (!command) {
    console.error(`Usage: node run.mjs <${Object.keys(all).join(' | ')}> [arguments for the check]`)
    process.exit(2)
  }
  if (command[0] === cli && cli === '') {
    console.error('@playwright/test is not installed in this app. Add it, and @axe-core/playwright, to devDependencies.')
    process.exit(1)
  }
  const child = spawn(process.execPath, [...command, ...rest], { stdio: 'inherit' })
  child.on('close', (code) => process.exit(code ?? 1))
}
