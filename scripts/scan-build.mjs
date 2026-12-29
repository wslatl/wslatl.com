// Checks the build output for four things, and fails on any of them:
//
//   - an email address in anything the site serves (prerendered HTML, React
//     Server Component payloads, browser scripts). Addresses may only reach
//     the browser scrambled (components/ui/email.tsx).
//   - an admin secret anywhere in the build, not only in what it serves:
//     the value of any secret in .env (CI writes canary values before
//     building), or anything shaped like a password hash or a GitHub token.
//     Only .next/cache is left out, the build's own scratch space, which
//     never ships and is deleted from every release.
//   - a page in the sitemap that is no longer prerendered, or an admin page
//     that is. Every public page is static but /careers, whose roles are
//     edited in the admin and whose form carries the time it was drawn;
//     only it and /admin render per request.
//   - a price unit such as "/mo" that starts a string, or follows a price in
//     one ("from $8.18/mo"), in what the site serves. Google reads one in a
//     page's inline data as a link, and lists /mo, /Monat and the rest as
//     404s. Draw units with the kit's perUnit, or write "a month".
//
//   npm run build && npm run scan:build
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative } from 'node:path'
import { parseEnv } from 'node:util'

const served = ['.next/server/app', '.next/static']
const address = /[a-z0-9._%+-]+@wslatl\.com/gi

if (!served.every((dir) => existsSync(dir))) {
  console.error('No build output found. Run `npm run build` first.')
  process.exit(1)
}

function files(dir, skip = '') {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (path === skip) return []
    return statSync(path).isDirectory() ? files(path, skip) : [path]
  })
}

const servedFiles = new Set(served.flatMap((dir) => files(dir)))
const builtFiles = files('.next', join('.next', 'cache'))

// Only the secret ones: GITHUB_REPO, say, may well appear in a page.
const secrets = existsSync('.env')
  ? Object.entries(parseEnv(readFileSync('.env', 'utf8'))).filter(
      ([name, value]) => /SECRET|TOKEN|PASSWORD|KEY/i.test(name) && value.trim().length >= 8,
    )
  : []
const secretShapes = [
  [/scrypt:\d+:\d+:\d+:[\w-]{16,}:[\w-]{16,}/, 'a password hash'],
  [/github_pat_\w{20,}/, 'a GitHub token'],
  [/\bgh[pousr]_[A-Za-z0-9]{36,}/, 'a GitHub token'],
]

const leaks = []
const secretLeaks = []
let scanned = 0
for (const file of builtFiles) {
  const text = readFileSync(file, 'utf8')
  for (const [name, value] of secrets) {
    if (text.includes(value.trim())) secretLeaks.push(`${relative('.', file)}: the value of ${name}`)
  }
  for (const [shape, what] of secretShapes) if (shape.test(text)) secretLeaks.push(`${relative('.', file)}: ${what}`)
  // Source maps are never served, and server code may hold an address it
  // only ever sends scrambled.
  if (!servedFiles.has(file) || file.endsWith('.map')) continue
  scanned++
  const found = text.match(address)
  if (found) leaks.push(`${relative('.', file)}: ${[...new Set(found)].join(', ')}`)
}

// Sitemap paths to the routes they are prerendered as: English pages sit at
// the plain paths and are built under /en (proxy.ts, i18n/routing.ts). The
// languages are the kit's, which i18n/config.ts re-exports.
const config = readFileSync('platform/i18n/config.ts', 'utf8')
const locales = [...(config.match(/export const locales = \[([^\]]*)\]/)?.[1] ?? '').matchAll(/'([a-z-]+)'/g)].map((m) => m[1])
const defaultLocale = config.match(/export const defaultLocale: Locale = '([a-z-]+)'/)?.[1]
const routes = new Set(Object.keys(JSON.parse(readFileSync('.next/prerender-manifest.json', 'utf8')).routes))
const sitemap = readFileSync('.next/server/app/sitemap.xml.body', 'utf8')
const pages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname)
const routeOf = (path) =>
  locales.includes(path.split('/')[1]) ? path : path === '/' ? `/${defaultLocale}` : `/${defaultLocale}${path}`
// Every message that is a lone unit ("/mo", "/Monat"), in every language.
const leaves = (value) => (typeof value === 'string' ? [value] : Object.values(value).flatMap(leaves))
const units = [...new Set(locales.flatMap((locale) => leaves(JSON.parse(readFileSync(`messages/${locale}.json`, 'utf8')))))].filter((value) =>
  /^\/[^\s/]+$/.test(value),
)
// A served price is $8.18 or still a {price} the browser fills in.
const unitLink = new RegExp(String.raw`(?:"|\d[.,]\d\d|\{\w+\})(?:${units.join('|')})(?!\p{L})`, 'gu')
const unitLinks = []
for (const file of servedFiles) {
  if (file.endsWith('.map')) continue
  const text = readFileSync(file, 'utf8')
  const found = text.match(unitLink)
  if (found) unitLinks.push(`${relative('.', file)}: ${[...new Set(found)].join(', ')}`)
}

// Public pages drawn per request on purpose, in every language.
const perRequest = new Set(['/careers'])
const unprefixed = (path) => (locales.includes(path.split('/')[1]) ? path.slice(path.indexOf('/', 1)) || '/' : path)
const notStatic = pages.filter((path) => !routes.has(routeOf(path)) && !perRequest.has(unprefixed(path)))
const adminStatic = [...routes].filter((route) => route === '/admin' || route.startsWith('/admin/'))

let failed = false
if (leaks.length) {
  console.error(`Email addresses in served files (render them with <Email> instead):\n${leaks.join('\n')}`)
  failed = true
}
if (secretLeaks.length) {
  console.error(`Admin secrets in served files (read them on the server only, as the kit's admin in platform/admin/server does):\n${secretLeaks.join('\n')}`)
  failed = true
}
if (!locales.length || !defaultLocale || pages.length === 0) {
  console.error('Could not read the languages from i18n/config.ts or the pages from the sitemap.')
  failed = true
}
if (!units.length) {
  console.error('Found no price units (such as "/mo") in the messages to look for.')
  failed = true
}
if (unitLinks.length) {
  console.error(`Price units Google reads as links (draw them with perUnit from the kit, or write "a month"):\n${unitLinks.slice(0, 40).join('\n')}`)
  failed = true
}
if (notStatic.length) {
  console.error(`Pages in the sitemap that are no longer prerendered:\n${notStatic.join('\n')}`)
  failed = true
}
if (adminStatic.length) {
  console.error(`Admin pages were prerendered, so they would show build-time data:\n${adminStatic.join('\n')}`)
  failed = true
}
if (failed) process.exit(1)

console.log(`No email addresses in ${scanned} served files.`)
console.log(`No admin secrets in the ${builtFiles.length} files of the build${secrets.length ? `, including the ${secrets.length} from .env` : ''}.`)
console.log(`All ${pages.length} pages in the sitemap are prerendered.`)
console.log(`No price unit (${units.join(', ')}) is left as a link in a served file.`)
