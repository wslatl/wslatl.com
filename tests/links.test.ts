import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join, relative, sep } from 'node:path'
import { describe, expect, it } from 'vitest'
import { mainNav, portalLinks, requestAccessLink } from '@/data/nav'
import { footerColumns } from '@/data/footer'
import { legalPages, legalSlug } from '@/data/legal'
import { games } from '@/data/games'
import { fullKitUrl } from '@/data/brand'
import { partners } from '@/data/partners'
import { productLines } from '@/data/pricing'
import { siteConfig } from '@/config/site'
import { messagesFor, wordsFor } from '@/i18n/words'

const en = messagesFor('en')
import { defaultLocale, localePath, locales } from '@/i18n/config'
import { isShortLink, shortLinks } from '@/config/links'
import { rootFiles } from '@/i18n/routing'
import nextConfig from '../next.config.mjs'

const root = join(__dirname, '..')

/** The slugs each dynamic route is statically generated for. */
const dynamicSlugs: Record<string, string[]> = {
  '/games/[slug]': games.map((game) => game.slug),
  '/legal/[slug]': legalPages.map(legalSlug),
  '/partners/[slug]': partners.map((partner) => partner.slug),
  // Admin records, made at run time: nothing to list.
  '/admin/(signed-in)/careers/[id]': [],
  '/admin/(signed-in)/careers/roles/[id]': [],
}

/** Every route the app serves, read from the app directory. */
function appRoutes(): Set<string> {
  const routes = new Set<string>()
  const walk = (dir: string) => {
    for (const name of readdirSync(dir)) {
      const path = join(dir, name)
      if (statSync(path).isDirectory()) walk(path)
      else if (name === 'page.tsx') {
        // Routes live under app/[locale]; links are written without the
        // language, which localePath() adds when a page renders.
        const full = '/' + relative(join(root, 'app'), dir).split(sep).join('/')
        const route = full.replace(/^\/\[locale\]/, '') || '/'
        // A catch-all is not a destination: it is where an unknown address
        // lands so that it gets our own 404 page, and nothing links to it.
        if (route.includes('[...')) continue
        if (route.includes('[')) {
          const slugs = dynamicSlugs[route]
          if (!slugs) throw new Error(`Add ${route} to dynamicSlugs in tests/links.test.ts`)
          for (const slug of slugs) routes.add(route.replace('[slug]', slug))
        } else {
          routes.add(route === '/' ? '/' : route.replace(/\/$/, ''))
        }
      }
    }
  }
  walk(join(root, 'app'))
  return routes
}

function sourceFiles(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return sourceFiles(path)
    return /\.(tsx?|mjs|json)$/.test(name) ? [path] : []
  })
}

/** Section ids rendered on the home page, found in the section components. */
function homeSectionIds(): Set<string> {
  const dir = join(root, 'components', 'sections')
  const ids = new Set<string>()
  for (const name of readdirSync(dir)) {
    const text = readFileSync(join(dir, name), 'utf8')
    for (const match of text.matchAll(/\bid="([a-z0-9-]+)"/g)) ids.add(match[1])
  }
  return ids
}

const routes = appRoutes()
// A retired file (the old favicon.svg) redirects to a file the site serves.
const exists = (path: string) => routes.has(path) || rootFiles.includes(path)
const sectionIds = homeSectionIds()
const pricingAnchors = new Set(productLines.map((l) => l.anchor))

/** Why an internal link is broken, or null when it resolves. */
function brokenReason(href: string): string | null {
  const [path, hash] = href.split('#')
  const route = path === '' ? '/' : path
  if (isShortLink(route)) return null
  if (!exists(route)) return `no route for ${href}`
  if (hash && route === '/' && !sectionIds.has(hash)) return `no #${hash} on the home page`
  if (hash && route === '/pricing' && !pricingAnchors.has(hash)) return `no #${hash} on /pricing`
  return null
}

const contactOptions = [
  { label: en.home.contact.options.discord.cta, href: siteConfig.links.discord },
  { label: en.home.contact.options.billing.cta, href: siteConfig.links.billing },
]

const allLinks = [
  ...mainNav(wordsFor(defaultLocale), defaultLocale),
  ...portalLinks(wordsFor(defaultLocale)),
  requestAccessLink(wordsFor(defaultLocale)),
  ...footerColumns(wordsFor(defaultLocale), defaultLocale, legalPages).flatMap((c) => c.links),
  ...legalPages.map((p) => ({ label: p.label, href: p.href })),
  ...contactOptions,
  // The brand kit page sends people to the full kit on Google Drive.
  { label: en.brand.getFullKit, href: fullKitUrl },
]

// Every check collects all failures and asserts once, so a broken link
// reports every problem at the same time and no assertion is ever skipped.
describe('links', () => {
  it('points every internal link at a real route and anchor', () => {
    const internal = allLinks.filter((link) => link.href.startsWith('/'))
    expect(internal.length).toBeGreaterThan(0)
    expect(internal.map((link) => brokenReason(link.href)).filter(Boolean)).toEqual([])
  })

  it('uses https for every external link', () => {
    const insecure = allLinks.filter(
      (link) => /^[a-z]+:/i.test(link.href) && !link.href.startsWith('mailto:') && !link.href.startsWith('https://'),
    )
    expect(insecure).toEqual([])
  })

  it('redirects retired URLs to pages and files that exist', async () => {
    const redirects = await nextConfig.redirects!()
    // Pattern rules (/en/:path*) stand for many pages at once, so they are
    // checked on their own below rather than looked up as a single route.
    const single = redirects.filter((r) => !r.source.includes(':') && !r.destination.includes(':'))
    const retired = single.filter((r) => r.permanent)
    expect(retired.length).toBeGreaterThan(0)
    expect(single.filter((r) => exists(r.source)).map((r) => r.source)).toEqual([])
    // A page exists in every language, so its language is left off here.
    const page = (path: string) => path.replace(/^\/(es|fr|de|pt)(?=\/)/, '')
    expect(retired.filter((r) => !exists(page(r.destination))).map((r) => r.destination)).toEqual([])
  })

  it('holds no more than 64 KB of any request body in memory', () => {
    // Next's default is 10 MB, held before any route checks who sent it.
    expect(nextConfig.experimental?.proxyClientMaxBodySize).toBe(64 * 1024)
  })

  it('sends the /en prefix to the plain English URL', async () => {
    // English is served at /pricing, not /en/pricing (proxy.ts). Both would
    // otherwise be the same page at two addresses.
    const redirects = await nextConfig.redirects!()
    expect(redirects).toContainEqual({ source: '/en', destination: '/', permanent: true })
    expect(redirects).toContainEqual({
      source: '/en/:path*',
      missing: [{ type: 'header', key: 'x-next-intl-locale' }],
      destination: '/:path*',
      permanent: true,
    })
  })

  it('sends a game no longer offered to the list, in the page\'s language', async () => {
    const redirects = await nextConfig.redirects!()
    for (const slug of ['battlefield-2042-portal', 'hell-let-loose', 'muck', 'grounded', 'no-more-room-in-hell', 'atlas']) {
      expect(games.map((game) => game.slug)).not.toContain(slug)
      expect(redirects).toContainEqual({ source: `/games/${slug}`, destination: '/games', permanent: true })
      expect(redirects).toContainEqual({ source: `/:locale([a-z]{2})/games/${slug}`, destination: '/:locale/games', permanent: true })
    }
  })

  it('redirects every short link, temporarily, to its https destination', async () => {
    const redirects = await nextConfig.redirects!()
    const problems = Object.entries(shortLinks).flatMap(([name, { path, url }]) => {
      const redirect = redirects.find((r) => r.source === path)
      if (!/^\/[a-z0-9-]+$/.test(path)) return [`${name}: ${path} is not a simple path`]
      if (!url.startsWith('https://')) return [`${name}: ${url} is not https`]
      if (!redirect) return [`${name}: no redirect for ${path}`]
      // Permanent redirects are cached by browsers, which would pin visitors
      // to an old destination after it changes.
      if (redirect.permanent) return [`${name}: ${path} must not be permanent`]
      if (redirect.destination !== url) return [`${name}: ${path} goes to ${redirect.destination}`]
      return []
    })
    expect(problems).toEqual([])
    const paths = Object.values(shortLinks).map((link) => link.path)
    expect(new Set(paths).size).toBe(paths.length)
  })

  it('links to panels and profiles only through their short links', () => {
    // Typing a destination into a page defeats the point: it would not follow
    // the next change to config/links.json.
    const destinations = Object.values(shortLinks).map((link) => link.url.replace(/\/$/, ''))
    const offenders = ['app', 'components', 'content', 'data', 'lib']
      .flatMap((dir) => sourceFiles(join(root, dir)))
      .flatMap((file) => {
        const text = readFileSync(file, 'utf8')
        return destinations.filter((url) => text.includes(url)).map((url) => `${relative(root, file)}: ${url}`)
      })
    expect(offenders).toEqual([])
  })

  it('keeps every legal document reachable at its old top-level URL', async () => {
    // Legal pages moved from /privacy to /legal/privacy (and so on). Old links
    // must keep working, so each document needs a permanent redirect.
    const redirects = await nextConfig.redirects!()
    const missing = legalPages
      .map((page) => ({ from: `/${legalSlug(page)}`, to: page.href }))
      .filter(({ from, to }) => !redirects.some((r) => r.source === from && r.destination === to && r.permanent))
    expect(missing).toEqual([])
  })
})

// lychee.toml tells the weekly Broken links run what to skip. A pattern wide
// enough to match our own pages would hide real breakage, so the only address
// of ours it may skip is the short link to a profile that blocks link checkers.
const ours = (path: string) => `${siteConfig.siteUrl}${path}`

describe('link checker settings', () => {
  const settings = readFileSync(join(root, 'lychee.toml'), 'utf8')
  const excludes = [...settings.matchAll(/^\s*'([^'\n]+)',\s*$/gm)].map((match) => new RegExp(match[1]))

  it('reads the exclusions it checks', () => {
    expect(excludes.length).toBeGreaterThan(0)
  })

  it('skips no page of ours, in any language', () => {
    const pages = [siteConfig.siteUrl, ...locales.flatMap((locale) => [...routes].map((route) => ours(localePath(locale, route))))]
    expect(pages.filter((url) => excludes.some((exclude) => exclude.test(url)))).toEqual([])
  })

  it('skips only the Trustpilot short link among our short links', () => {
    // That address redirects to a site that answers 403 to anything but a
    // browser, and the checker judges a redirect by where it ends up.
    const skipped = Object.entries(shortLinks)
      .filter(([, link]) => excludes.some((exclude) => exclude.test(ours(link.path))))
      .map(([name]) => name)
    expect(skipped).toEqual(['trustpilot'])
  })
})
