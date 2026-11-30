// @ts-check
import { createHash } from 'node:crypto'
import { themeInitScript } from './init-script.mjs'

/**
 * The theme script's hash as a Content-Security-Policy source, for a policy
 * that allows inline scripts by hash and not with 'unsafe-inline':
 *
 *   `script-src 'self' ${themeScriptSource}`
 *
 * The admin needs none of this: its policy gives every script the page's
 * nonce, and ThemeScript takes it.
 */
export const themeScriptSource = `'sha256-${createHash('sha256').update(themeInitScript).digest('base64')}'`
