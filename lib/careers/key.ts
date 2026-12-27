import 'server-only'
import { createHmac, hkdfSync, timingSafeEqual } from 'node:crypto'
import { readFile } from 'node:fs/promises'
import { join } from 'node:path'

/**
 * CAREERS_KEY: 32 random bytes in base64 (`npm run careers:key` prints one).
 * It belongs in the hosting panel's startup variables, never in .env, which
 * the host's backups hold beside the data it opens. Null when unset or not
 * 32 bytes, and then the form is closed and nothing is stored.
 */
export function careersKey(env: NodeJS.ProcessEnv = process.env): Buffer | null {
  const value = env.CAREERS_KEY?.trim()
  if (!value) return null
  const key = Buffer.from(value, 'base64')
  return key.length === 32 ? key : null
}

/** What is wrong with the key, in a sentence for the admin and the log, or null. */
export function careersKeyProblem(env: NodeJS.ProcessEnv = process.env): string | null {
  if (!env.CAREERS_KEY?.trim()) return 'CAREERS_KEY is not set, so the form is closed. Add it in the panel\'s startup variables (npm run careers:key prints one), not in .env.'
  return careersKey(env) ? null : 'CAREERS_KEY is not 32 bytes in base64. Make a new one with npm run careers:key.'
}

/** A separate key for signing the form's load time, so the sealing key signs nothing. */
function formKey(key: Buffer): Buffer {
  return Buffer.from(hkdfSync('sha256', key, Buffer.alloc(0), 'wslatl careers form time', 32))
}

const MIN_MS = 3000
const MAX_MS = 24 * 60 * 60 * 1000

const sign = (key: Buffer, at: number) => createHmac('sha256', formKey(key)).update(`careers:${at}`).digest('base64url')

/** The token the form carries: when the page was drawn, signed. */
export function formToken(key: Buffer, now = Date.now()): string {
  return `${now}.${sign(key, now)}`
}

/**
 * What the token says: ok (ours, and the form was open 3 seconds to a day),
 * old (ours, but the page was drawn over a day ago: a tab left open), or bad
 * (not ours, or sent within 3 seconds: a script).
 */
export function checkFormToken(key: Buffer, token: unknown, now = Date.now()): 'ok' | 'old' | 'bad' {
  if (typeof token !== 'string' || token.length > 100) return 'bad'
  const time = Number(token.split('.')[0])
  if (!Number.isSafeInteger(time)) return 'bad'
  // The whole token, letter for letter: the form's route counts each one once.
  const expected = Buffer.from(formToken(key, time))
  const given = Buffer.from(token)
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return 'bad'
  const age = now - time
  if (age < MIN_MS) return 'bad'
  return age <= MAX_MS ? 'ok' : 'old'
}

/** True when CAREERS_KEY is written in the .env at `folder`, where the host's backups would hold it. */
export async function keyInDotEnv(folder: string): Promise<boolean> {
  const text = await readFile(join(folder, '.env'), 'utf8').catch(() => '')
  return /^\s*CAREERS_KEY\s*=\s*\S/m.test(text)
}
