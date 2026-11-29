#!/usr/bin/env node
import { spawn } from 'node:child_process'
import { resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

/**
 * What a clean install must not say: any line npm marks deprecated, and
 * any vulnerability it reports. npm prints "npm warn deprecated pkg@1:
 * reason", and ends with "found 0 vulnerabilities" or "N vulnerabilities
 * (1 low, 2 high)" followed by "To address ... run npm audit fix".
 * @param {string} output everything npm printed, both streams
 * @returns {string[]} the offending lines, trimmed, in order
 */
export function installProblems(output) {
  /** @type {string[]} */
  const problems = []
  for (const raw of output.split(/\r?\n/)) {
    const line = raw.trim()
    if (/\bdeprecated\b/i.test(line)) problems.push(line)
    else if (/\b(?!0\b)\d+ (?:[\w-]+ ){0,2}vulnerabilit(?:y|ies)\b/i.test(line)) problems.push(line)
  }
  return problems
}

/**
 * Runs npm ci in a folder, as the updater does on a server (no scripts).
 * @param {string} folder
 * @returns {Promise<{ code: number | null, output: string }>}
 */
function npmCi(folder) {
  return new Promise((resolvePromise, reject) => {
    // npm is npm.cmd on Windows, which spawn only starts through a shell.
    const child = spawn('npm', ['ci', '--no-fund', '--ignore-scripts'], { cwd: folder, shell: process.platform === 'win32' })
    let output = ''
    child.stdout.on('data', (chunk) => (output += chunk))
    child.stderr.on('data', (chunk) => (output += chunk))
    child.on('error', reject)
    child.on('close', (code) => resolvePromise({ code, output }))
  })
}

async function main() {
  const folder = resolve(process.argv[2] ?? '.')
  const { code, output } = await npmCi(folder)
  if (code !== 0) {
    console.error(output)
    console.error(`npm ci failed in ${folder} (exit ${code}).`)
    process.exitCode = 1
    return
  }
  const problems = installProblems(output)
  if (problems.length === 0) {
    console.log(`Clean install in ${folder}: no deprecation warnings, no vulnerabilities.`)
    return
  }
  console.error(`Install in ${folder} is not clean: ${problems.length} line${problems.length === 1 ? '' : 's'}.`)
  for (const line of problems) console.error(`- ${line}`)
  process.exitCode = 1
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main().catch((error) => {
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
  })
}
