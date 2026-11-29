#!/usr/bin/env node
import { spawn } from 'node:child_process'
import { setTimeout as sleep } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'

/**
 * Runs `npm audit signatures` up to three times. The registry sometimes
 * answers a GitHub runner badly for one package (a body of "OK" where its
 * attestations should be, or no key for a signature), and the same lockfile
 * verifies on the next try. A signature that really does not check out
 * fails every try, so this still fails.
 *
 *   node platform/tools/audit-signatures.mjs
 */

/**
 * @param {() => Promise<number | null>} run one attempt; its exit code
 * @param {{ tries?: number, waitMs?: number, log?: (line: string) => void, wait?: (ms: number) => Promise<unknown> }} [options]
 * @returns {Promise<boolean>} whether an attempt passed
 */
export async function withRetries(run, { tries = 3, waitMs = 15_000, log = console.log, wait = sleep } = {}) {
  for (let attempt = 1; attempt <= tries; attempt++) {
    if ((await run()) === 0) return true
    if (attempt < tries) {
      log(`npm audit signatures did not verify on attempt ${attempt} of ${tries}; trying again.`)
      await wait(waitMs)
    }
  }
  return false
}

/** @returns {Promise<number | null>} */
function auditSignatures() {
  return new Promise((resolve, reject) => {
    // npm is npm.cmd on Windows, which spawn only starts through a shell.
    const child = spawn('npm', ['audit', 'signatures'], { stdio: 'inherit', shell: process.platform === 'win32' })
    child.on('error', reject)
    child.on('close', resolve)
  })
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  withRetries(auditSignatures)
    .then((passed) => {
      if (!passed) {
        console.error('npm audit signatures failed on every attempt.')
        process.exitCode = 1
      }
    })
    .catch((error) => {
      console.error(error instanceof Error ? error.message : error)
      process.exitCode = 1
    })
}
