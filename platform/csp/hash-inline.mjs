#!/usr/bin/env node
// @ts-check
// Lists the inline scripts of every page the build made, by their SHA-256,
// in .next/inline-scripts.json, so the public Content-Security-Policy can
// name them (pages.ts) where it would otherwise allow every inline script.
// Run it after every build, in the app's folder:
//
//   "postbuild": "node platform/csp/hash-inline.mjs"
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'

/** The list, in the build's own folder, so it goes wherever the build goes. */
export const hashFile = 'inline-scripts.json'

/** The types a policy applies to. Any other, such as application/ld+json, is data a browser never runs. */
const runs = /^(?:module|importmap|speculationrules|(?:text|application)\/(?:java|ecma)script)?$/i

/**
 * The policy sources of the inline scripts in a page, each once.
 * @param {string} html
 * @returns {string[]}
 */
export function inlineScriptSources(html) {
  const sources = new Set()
  for (const [, attributes, code] of html.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\b[^>]*>/gi)) {
    if (/\ssrc\s*=/i.test(attributes)) continue
    const type = /\stype\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]*))/i.exec(attributes)
    if (!runs.test((type?.[1] ?? type?.[2] ?? type?.[3] ?? '').trim())) continue
    sources.add(`'sha256-${createHash('sha256').update(code).digest('base64')}'`)
  }
  return [...sources]
}

/**
 * Every page the build made, by its address inside the app (/en/pricing),
 * with its inline scripts. A page that is made again while the site runs
 * would get scripts this list has never seen, and a browser would refuse
 * them, so one stops the build.
 * @param {string} buildDir the build's folder, .next
 * @returns {Record<string, string[]>}
 */
export function hashBuild(buildDir) {
  const pages = join(buildDir, 'server', 'app')
  if (!existsSync(pages)) throw new Error(`No build in ${buildDir}. Run this after next build.`)
  const { routes } = JSON.parse(readFileSync(join(buildDir, 'prerender-manifest.json'), 'utf8'))
  /** @type {Record<string, string[]>} */
  const list = {}
  for (const name of readdirSync(pages, { recursive: true, encoding: 'utf8' }).toSorted()) {
    if (!name.endsWith('.html')) continue
    const path = `/${name.replaceAll('\\', '/').slice(0, -'.html'.length)}`.replace(/^\/index$/, '/')
    if (routes[path] && routes[path].initialRevalidateSeconds !== false)
      throw new Error(`${path} is made again while the site runs (revalidate), so its inline scripts can't be listed. Make it static or draw it for each request.`)
    list[path] = inlineScriptSources(readFileSync(join(pages, name), 'utf8'))
  }
  return list
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const buildDir = resolve('.next')
  const list = hashBuild(buildDir)
  writeFileSync(join(buildDir, hashFile), JSON.stringify(list))
  console.log(`Inline scripts of ${Object.keys(list).length} pages listed in .next/${hashFile}.`)
}
