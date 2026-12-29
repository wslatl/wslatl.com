import { createHash, randomBytes } from 'node:crypto'
import { existsSync, readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import shortLinks from '../../config/links.json' with { type: 'json' }
import { partners } from '../../data/partners'
import { cookieProblems, headerProblems } from '../../scripts/check-security.mjs'
import { fakeGitHub, type FakeGitHub } from '../attack/fake-github'
import { raw, root, type Site, startSite } from './server'

/**
 * The attack tests again, against the real thing: the site as `npm run
 * build` made it, run by `next start`. What only a build can show is here:
 * the headers Next adds from next.config.mjs, the pages themselves, Next's
 * own redirects, and what the server prints.
 *
 *   npm run build && npm run test:http
 */
let site: Site
let github: FakeGitHub
const answers: string[] = []

/** Release notes as whoever publishes a release could write them. */
const hostileNotes = [
  'Changes',
  '- <script>alert("notes")</script>',
  '- <img src=x onerror=alert(1)>',
  '- [click](javascript:alert(1))',
  '- [data](data:text/html,<script>alert(1)</script>)',
  '- ![x](https://evil.example/track.png)',
  '- <iframe src="https://evil.example"></iframe>',
].join('\n')

beforeAll(async () => {
  github = await fakeGitHub('wslatl/wslatl.com', [], {
    tag_name: 'v99.0.0',
    name: 'v99.0.0',
    body: hostileNotes,
    html_url: 'javascript:alert(1)',
    published_at: '2026-11-10T00:00:00Z',
    draft: false,
    prerelease: false,
  })
  site = await startSite({ GITHUB_API_URL: github.api })
}, 120_000)

afterAll(async () => {
  await site?.stop()
  await github?.close()
})

/** A request to the site that keeps its answer, so the secrets check at the end can read every one. */
async function ask(path: string, init: RequestInit = {}): Promise<Response> {
  const response = await fetch(`${site.base}${path}`, { redirect: 'manual', signal: AbortSignal.timeout(30_000), ...init })
  const body = await response.clone().text()
  answers.push(`${response.status} ${path}\n${[...response.headers].map(([name, value]) => `${name}: ${value}`).join('\n')}\n\n${body}`)
  return response
}

const sameSite = () => ({ origin: site.base, 'sec-fetch-site': 'same-origin', 'content-type': 'application/json' })

/** The browser's device cookie from its first sign-in, sent with every later one, as a browser would. */
let device = ''

async function signIn(): Promise<{ cookie: string; setCookies: string[] }> {
  const response = await ask('/admin/api/login', {
    method: 'POST',
    headers: { ...sameSite(), ...(device && { cookie: device }) },
    body: JSON.stringify({ password: site.password }),
  })
  expect(response.status).toBe(200)
  const setCookies = response.headers.getSetCookie()
  device = setCookies.find((header) => header.startsWith('admin_device='))?.split(';')[0] ?? ''
  const session = setCookies.find((header) => header.startsWith('__Host-wslatl_admin=')) ?? ''
  return { cookie: session.split(';')[0], setCookies }
}

describe('the security headers', () => {
  it('are on every kind of answer: pages, files, errors, redirects, refusals and the admin', async () => {
    const home = await (await ask('/')).text()
    const asset = /\/_next\/static\/[^"']+\.js/.exec(home)?.[0]
    expect(asset).toBeTruthy()
    const { cookie } = await signIn()
    const kinds: [string, string, RequestInit, { admin?: boolean; page?: boolean; sitemap?: boolean }][] = [
      ['the home page', '/', {}, {}],
      ['a page', '/pricing', {}, {}],
      ['a page in Spanish', '/es/pricing', {}, {}],
      ['a legal document', '/legal/privacy', {}, {}],
      ['a page that does not exist', '/no-such-page', {}, {}],
      ['an unknown game in German', '/de/games/no-such-game', {}, {}],
      ['an address under /_next/ that is none of its files', '/_next/games/no-such-game', {}, {}],
      ['a missing file', '/no-such-file.js', {}, {}],
      ['a script', asset ?? '/', {}, {}],
      ['a share card', '/og?path=/pricing&locale=en', {}, {}],
      ['a share card that does not exist', '/og?path=/nope', {}, {}],
      ['the company profile', '/company.json', {}, {}],
      ['llms.txt', '/llms.txt', {}, {}],
      ['robots.txt', '/robots.txt', {}, {}],
      ['security.txt', '/.well-known/security.txt', {}, {}],
      ['the careers page', '/careers', {}, {}],
      ['the sitemap', '/sitemap.xml', {}, { sitemap: true }],
      // Not the redirects of moved pages and short links: Next sends those
      // without the headers of next.config.mjs. They have no content, the
      // page each leads to has every header, and SECURITY.md has the rest.
      ['a method the site does not take', '/', { method: 'PUT' }, {}],
      ['a Server Action', '/pricing', { method: 'POST', headers: { 'next-action': 'x' } }, {}],
      ['the admin, signed out', '/admin', {}, { admin: true }],
      ['the sign-in page', '/admin/login', {}, { admin: true, page: true }],
      ['the dashboard', '/admin', { headers: { cookie } }, { admin: true, page: true }],
      ['a page under /admin that does not exist', '/admin/no-such-page', {}, { admin: true, page: true }],
      ['an admin route, signed out', '/admin/api/update', {}, { admin: true }],
      ['an admin route, wrong method', '/admin/api/login', {}, { admin: true }],
      ['an admin route, a method nobody takes', '/admin/api/update', { method: 'DELETE' }, { admin: true }],
    ]
    for (const [what, path, init, options] of kinds) {
      const response = await ask(path, init)
      expect(headerProblems(response.headers, options), `${what} (${response.status})`).toEqual([])
    }
  })

  it('give each admin page its own nonce, carried by every script on it, and leave no inline style to block', async () => {
    const { cookie } = await signIn()
    const seen = new Set<string>()
    for (const [path, headers] of [
      ['/admin/login', {}],
      ['/admin/login', {}],
      ['/admin', { cookie }],
      ['/admin/no-such-page', {}],
    ] as const) {
      const response = await ask(path, { headers })
      const html = await response.text()
      const nonce = /'nonce-([^']+)'/.exec(response.headers.get('content-security-policy') ?? '')?.[1] ?? ''
      expect(nonce, path).not.toBe('')
      seen.add(nonce)
      const scripts = [...html.matchAll(/<script\b[^>]*>/gi)].map(([tag]) => tag)
      expect(scripts.length, path).toBeGreaterThan(0)
      for (const tag of scripts) expect(tag, path).toContain(`nonce="${nonce}"`)
      expect(html, path).not.toMatch(/\sstyle="/)
      expect([...html.matchAll(/<style\b[^>]*>/gi)].filter(([tag]) => !tag.includes(`nonce="${nonce}"`)), path).toEqual([])
    }
    expect(seen.size).toBe(4)
  })

  it('name every inline script of every public page, allow no other, and leave no inline style to block', async () => {
    // What a browser does with the policy: an inline script runs only when
    // its hash or its nonce is in it.
    const built = Object.keys(JSON.parse(readFileSync(join(root, '.next', 'prerender-manifest.json'), 'utf8')).routes)
    const pages = built.filter((path) => existsSync(join(root, '.next', 'server', 'app', `${path}.html`)) && !path.startsWith('/_')).map((path) => path.replace(/^\/en(?=\/|$)/, '') || '/')
    expect(pages.length).toBeGreaterThan(200)
    const drawn = ['/careers', '/es/careers', '/no-such-page', '/de/no-such-page', '/games/no-such-game', '/100%25', '/legal%2Fprivacy', '/clients/gone.png', '/email/gone.png', '/partners/nobody/gone.png']
    const check = async (path: string) => {
      // Not fetch, which marks its requests as a page's own: those open no
      // document, and get the policy without the hashes.
      const response = await raw(site.base, 'GET', path, { 'sec-fetch-mode': 'navigate' })
      const policy = String(response.headers['content-security-policy'] ?? '')
      const sources = /script-src ([^;]*)/.exec(policy)?.[1].split(' ') ?? []
      const scripts = [...response.body.matchAll(/<script\b([^>]*)>([\s\S]*?)<\/script\b[^>]*>/gi)].filter(([, attributes]) => !/\ssrc=|ld\+json/.test(attributes))
      expect(scripts.length, path).toBeGreaterThan(0)
      const refused = scripts.filter(([, attributes, code]) => {
        const nonce = /\snonce="([^"]+)"/.exec(attributes)?.[1]
        return !sources.includes(`'sha256-${createHash('sha256').update(code).digest('base64')}'`) && !(nonce && sources.includes(`'nonce-${nonce}'`))
      })
      expect(refused.map(([, , code]) => code.slice(0, 80)), path).toEqual([])
      expect(policy, path).not.toContain(',')
      expect(sources, path).not.toContain("'unsafe-inline'")
      expect(policy, path).toContain("style-src 'self';")
      expect(response.body.match(/<[a-z][^>]*\sstyle=|<style\b/gi) ?? [], path).toEqual([])
      expect(sources.filter((source) => !source.startsWith("'")), path).toEqual(['https://static.cloudflareinsights.com/beacon.min.js/'])
      expect(sources.some((source) => source.startsWith("'nonce-")), path).toBe(drawn.includes(path))
    }
    const all = [...pages, ...drawn]
    for (let at = 0; at < all.length; at += 10) await Promise.all(all.slice(at, at + 10).map(check))
  }, 180_000)

  it('tell browsers to load every page resource over HTTPS (upgrade-insecure-requests)', async () => {
    // The browser check's build alone leaves it out (CI and QUALITY_PLAIN_HTTP
    // together, next.config.mjs). This build has neither, as a server's has not.
    for (const path of ['/', '/pricing', '/es/games']) {
      const policy = (await ask(path)).headers.get('content-security-policy') ?? ''
      expect(policy, path).toContain('upgrade-insecure-requests')
    }
  })

  it('keep the admin out of every cache and every search engine', async () => {
    const { cookie } = await signIn()
    for (const [path, headers] of [
      ['/admin/login', {}],
      ['/admin', { cookie }],
      ['/admin/api/update', { cookie }],
    ] as const) {
      const response = await ask(path, { headers })
      expect(response.headers.get('cache-control'), path).toMatch(/no-store/)
      expect(response.headers.get('x-robots-tag'), path).toMatch(/noindex/)
    }
  })

  it('ask Cloudflare to add no script to an admin page, and tell the next page only the site', async () => {
    const { cookie } = await signIn()
    for (const [path, headers] of [
      ['/admin/login', {}],
      ['/admin', { cookie }],
    ] as const) {
      const response = await ask(path, { headers })
      expect(response.headers.get('cache-control'), path).toBe('private, no-store, no-transform')
      expect(response.headers.get('referrer-policy'), path).toBe('strict-origin')
    }
  })
})

describe('llms.txt', () => {
  it('is served as plain text at the root, and nowhere under a language', async () => {
    const response = await ask('/llms.txt')
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('text/plain; charset=utf-8')
    expect(await response.text()).toMatch(/^# WSLATL\n/)
    expect((await ask('/es/llms.txt')).status).toBe(404)
  })
})

describe('security.txt', () => {
  it('says where to report a problem, with a date still ahead, and leaves the rest of /.well-known/ a 404', async () => {
    const response = await ask('/.well-known/security.txt')
    const text = await response.text()
    expect(response.status).toBe(200)
    expect(response.headers.get('content-type')).toBe('text/plain; charset=utf-8')
    expect(text).toContain('Contact: mailto:support@wslatl.com?subject=Security\n')
    expect(text).toContain('Canonical: https://wslatl.com/.well-known/security.txt\n')
    expect(Date.parse(/^Expires: (.+)$/m.exec(text)?.[1] ?? '')).toBeGreaterThan(Date.now())
    expect((await ask('/.well-known/anything')).status).toBe(404)
  })
})

describe('what other sites may load', () => {
  it('is the public pages and pictures, and never the API', async () => {
    for (const path of ['/', '/logo.png', '/og?path=/pricing&locale=en', '/company.json']) {
      expect((await ask(path)).headers.get('cross-origin-resource-policy'), path).toBe('cross-origin')
    }
    for (const path of ['/api', '/api/careers/apply', '/api/nothing']) {
      expect((await ask(path)).headers.get('cross-origin-resource-policy'), path).toBe('same-origin')
    }
  })
})

describe('the shared email pictures', () => {
  it('are kept for a year, and a missing one or anything else under /email/ is never kept', async () => {
    for (const path of ['/email/wslatl-wide-dark.png', '/email/wslatl-mark.png']) {
      const response = await ask(`${path}?v=20261121`)
      expect(response.status, path).toBe(200)
      expect(response.headers.get('cache-control'), path).toBe('public, max-age=31536000, immutable')
      // Loaded by mail clients, so any site may show them.
      expect(response.headers.get('cross-origin-resource-policy'), path).toBe('cross-origin')
    }
    const missing = await ask('/email/missing.png')
    expect(missing.status).toBe(404)
    for (const path of ['/email/missing.png', '/email/wslatl-mark.png.bak', '/email/pricing']) {
      const response = path === '/email/missing.png' ? missing : await ask(path)
      expect(response.headers.get('cache-control') ?? '', path).not.toMatch(/immutable|max-age=31536000/)
    }
  })
})

describe('the session, through the real server', () => {
  it('is a __Host- cookie with every flag, beside a device cookie with every flag, and only the real one opens the dashboard', async () => {
    const { cookie, setCookies } = await signIn()
    expect(setCookies.map((header) => header.split('=')[0]).toSorted()).toEqual(['__Host-wslatl_admin', 'admin_device'])
    for (const header of setCookies) expect(cookieProblems(header), header.split('=')[0]).toEqual([])
    expect(setCookies.find((header) => header.startsWith('admin_device='))).toMatch(/Path=\/admin(;|$)/)
    expect(cookie.startsWith('__Host-wslatl_admin=')).toBe(true)
    expect((await ask('/admin', { headers: { cookie } })).status).toBe(200)
    const tampered = `${cookie.slice(0, -1)}${cookie.endsWith('A') ? 'B' : 'A'}`
    for (const forged of [tampered, `${cookie}=`, '__Host-wslatl_admin=a.b', `wslatl_admin=${cookie.split('=')[1]}`]) {
      const page = await ask('/admin', { headers: { cookie: forged } })
      expect(page.status, forged).toBe(307)
      expect(page.headers.get('location'), forged).toBe('/admin/login')
      expect((await ask('/admin/api/update', { headers: { cookie: forged } })).status, forged).toBe(401)
    }
  })

  it('ends for good on sign-out: the old cookie opens nothing', async () => {
    const { cookie } = await signIn()
    const out = await ask('/admin/api/logout', { method: 'POST', headers: { ...sameSite(), cookie }, body: '{}' })
    expect(out.status).toBe(200)
    expect(out.headers.get('set-cookie')).toMatch(/^__Host-wslatl_admin=;/)
    expect((await ask('/admin', { headers: { cookie } })).status).toBe(307)
    expect((await ask('/admin/api/update', { headers: { cookie } })).status).toBe(401)
  })

  it('cannot be started, used or ended from another site', async () => {
    const { cookie } = await signIn()
    const elsewhere = { origin: 'https://evil.example', 'sec-fetch-site': 'cross-site', 'content-type': 'application/json' }
    expect((await ask('/admin/api/login', { method: 'POST', headers: elsewhere, body: JSON.stringify({ password: site.password }) })).status).toBe(403)
    expect((await ask('/admin/api/update', { method: 'POST', headers: { ...elsewhere, cookie }, body: '{}' })).status).toBe(403)
    expect((await ask('/admin/api/logout', { method: 'POST', headers: { ...elsewhere, cookie }, body: '{}' })).status).toBe(403)
    expect((await ask('/admin/api/update', { headers: { cookie, origin: 'https://evil.example', 'sec-fetch-site': 'cross-site' } })).status).toBe(403)
    expect((await ask('/admin/api/update', { headers: { cookie } })).status).toBe(200)
  })

  it('asks for one update when two requests arrive at once', async () => {
    const { cookie } = await signIn()
    const both = await Promise.all([1, 2].map(() => ask('/admin/api/update', { method: 'POST', headers: { ...sameSite(), cookie }, body: '{}' })))
    expect(both.map((response) => response.status).toSorted()).toEqual([202, 409])
    expect(existsSync(join(site.updaterDir, 'request.json'))).toBe(true)
  })
})

describe('the dashboard', () => {
  it('shows release notes from GitHub as text: no script, frame or unsafe link gets through', async () => {
    const { cookie } = await signIn()
    const html = await (await ask('/admin', { headers: { cookie } })).text()
    expect(html).toContain('v99.0.0')
    expect(html).not.toMatch(/<script>alert|<img[^>]+onerror|<iframe|href="javascript:|href="data:|src="https:\/\/evil/i)
  })
})

describe('redirects', () => {
  it('never send anyone to another site, however the address is bent', async () => {
    const short = new Map(Object.values(shortLinks).map(({ path, url }) => [path, url]))
    const probes = [
      '//evil.example',
      '//evil.example/x',
      '/\\evil.example',
      '/%2F%2Fevil.example',
      '/%5Cevil.example',
      '/en//evil.example',
      '/en/%2F%2Fevil.example',
      '/en/%2Fevil.example',
      '/en/%5Cevil.example',
      '/en/%5C%5Cevil.example',
      '/en/\\evil.example',
      '/en/https:%2F%2Fevil.example',
      '/en/https://evil.example',
      '/en/%09/evil.example',
      '/en/%2F%5Cevil.example',
      '/en/%2e%2e/%2e%2e//evil.example',
      '/en/%0d%0aLocation:%20https://evil.example',
      '/en/?next=//evil.example',
      '/en',
      '/en/',
      '/en/pricing',
      '/en/privacy',
      '/privacy/..//evil.example',
      '/es//evil.example',
      '/admin//evil.example',
      '/admin/..//evil.example',
      '/%E3%80%82evil.example',
      '/en/%E3%80%82evil.example',
      '/@evil.example',
      '/discord/..//evil.example',
      ...short.keys(),
    ]
    let redirects = 0
    for (const path of probes) {
      const response = await raw(site.base, 'GET', path)
      if (response.status < 300 || response.status >= 400) continue
      redirects++
      const location = String(response.headers.location ?? '')
      // A short link goes to its own destination, from config/links.json, and nothing else does.
      const destination = short.get(path)
      const allowed = destination
        ? new URL(location).href === new URL(destination).href
        : !/^(\/\/|\/\\|\\)/.test(location) && new URL(location, site.base).origin === site.base
      expect(allowed, `${path} -> ${location}`).toBe(true)
    }
    expect(redirects).toBeGreaterThan(10)
  })

  it('never send an address with %25 or %2f in it back to itself, and still drop /en', async () => {
    for (const path of ['/pricing%2f', '/admin%2f', '/%2561dmin', '/100%25', '/pricing%2Fx', '/es/100%25']) {
      const response = await raw(site.base, 'GET', path)
      expect(response.status, path).toBe(404)
    }
    for (const [path, target] of [['/en/pricing', '/pricing'], ['/en/pricing%2f', '/pricing%2f']] as const) {
      const response = await raw(site.base, 'GET', path)
      expect(response.status, path).toBe(308)
      expect(response.headers.location, path).toBe(target)
    }
  })

  it('send a visitor who came over plain HTTP to the same address on HTTPS, whatever Host they name', async () => {
    for (const path of ['/', '/pricing?x=1', '/es/pricing', '/admin/login', '/admin/api/update', '/no-such-page']) {
      const response = await raw(site.base, 'GET', path, { 'cf-visitor': '{"scheme":"http"}', host: 'evil.example' })
      expect(response.status, path).toBe(308)
      expect(response.headers.location, path).toBe(`https://wslatl.com${path}`)
    }
    expect((await raw(site.base, 'GET', '/', { 'cf-visitor': '{"scheme":"https"}' })).status).toBe(200)
  })
})

describe('methods', () => {
  it('give a 405 to anything naming a Server Action, and to any method but a read', async () => {
    for (const path of ['/', '/pricing', '/es', '/og', '/company.json', '/admin', '/admin/login', '/admin/api/login', '/admin/api/update']) {
      for (const method of ['GET', 'POST']) {
        expect((await ask(path, { method, headers: { 'next-action': '7f'.repeat(21) } })).status, `${method} ${path}`).toBe(405)
      }
      for (const method of ['PUT', 'PATCH', 'DELETE', 'OPTIONS']) {
        expect((await ask(path, { method })).status, `${method} ${path}`).toBe(405)
      }
    }
  })

  it('never echo a request back (TRACE, or a request for *), cookies and headers included', async () => {
    const canary = `trace-canary-${randomBytes(8).toString('hex')}`
    for (const [method, path] of [
      ['TRACE', '/'],
      ['TRACE', '/admin/login'],
      ['TRACE', '/admin/api/update'],
      ['OPTIONS', '*'],
      ['GET', '*'],
      ['HEAD', '*'],
    ]) {
      const response = await raw(site.base, method, path, { cookie: `__Host-wslatl_admin=${canary}`, 'x-canary': canary })
      expect(response.status, `${method} ${path}`).toBeGreaterThanOrEqual(400)
      expect(response.body, `${method} ${path}`).not.toContain(canary)
      expect(JSON.stringify(response.headers), `${method} ${path}`).not.toContain(canary)
    }
    // Next answers both before proxy.ts runs, with none of the headers: a
    // risk taken on purpose, which SECURITY.md names, so the owner knows
    // what closes it (only Cloudflare reaching the server).
    const security = readFileSync(join(root, 'SECURITY.md'), 'utf8')
    const risks = security.slice(security.indexOf('### Risks taken on purpose'), security.indexOf('## Encryption'))
    expect(risks).toMatch(/`TRACE` requests, and requests for `\*`/)
  })
})

describe('a large request body', () => {
  it('is turned away, and the site keeps answering', async () => {
    const body = JSON.stringify({ padding: 'x'.repeat(1024 * 1024) })
    expect((await ask('/admin/api/logout', { method: 'POST', headers: sameSite(), body })).status).toBe(413)
    expect((await ask('/')).status).toBe(200)
  })
})

/** One sign-in attempt from a page on the site, with these headers on top. */
const guess = (headers: Record<string, string>, password = 'a guess') =>
  ask('/admin/api/login', { method: 'POST', headers: { ...sameSite(), ...headers }, body: JSON.stringify({ password }) })

describe('a flood of guesses from many addresses', () => {
  it('keeps out everyone but a browser that signed in before, and a forged device cookie earns nothing', async () => {
    expect(device).toMatch(/^admin_device=.+/)
    // Thirty wrong guesses, each from an address of its own, fill the limit everyone shares.
    for (let i = 1; i <= 30; i++) expect((await guess({ 'cf-connecting-ip': `198.18.0.${i}` })).status).toBe(401)
    expect((await guess({ 'cf-connecting-ip': '198.18.1.1' }, site.password)).status).toBe(429)
    const forged = `${device.slice(0, -1)}${device.endsWith('A') ? 'B' : 'A'}`
    expect((await guess({ 'cf-connecting-ip': '198.18.1.2', cookie: forged }, site.password)).status).toBe(429)
    expect((await guess({ 'cf-connecting-ip': '198.18.1.3', cookie: 'admin_device=made.up' }, site.password)).status).toBe(429)
    // The owner's own browser still gets in.
    expect((await guess({ 'cf-connecting-ip': '198.18.1.4', cookie: device }, site.password)).status).toBe(200)
  }, 120_000)
})

/** A slug no list has, new every time. */
const madeUp = () => `no-such-${randomBytes(6).toString('hex')}`

/** Every file under a folder, as paths relative to it. */
function filesUnder(dir: string, prefix = ''): string[] {
  if (!existsSync(join(dir, prefix))) return []
  return readdirSync(join(dir, prefix), { withFileTypes: true }).flatMap((entry) => {
    const path = prefix ? `${prefix}/${entry.name}` : entry.name
    return entry.isDirectory() ? filesUnder(dir, path) : [path]
  })
}

describe('a made-up game, document or partner', () => {
  it('is our 404 page, and writes nothing to the disk however many are asked for', async () => {
    // Each page under these has its address made up by whoever asks, and
    // Next kept every one it answered as a file under .next/server, about
    // 126 KB each, for good: a flood of made-up addresses filled the disk,
    // and a server over its disk limit is stopped by Pterodactyl.
    const server = join(root, '.next', 'server')
    const before = new Set(filesUnder(server))
    for (const list of ['/games', '/es/games', '/legal', '/fr/legal', '/partners', '/de/partners']) {
      // The 404's title is in the address's own language.
      const lang = /^\/(es|fr|de|pt)\//.exec(list)?.[1] ?? 'en'
      const messages = JSON.parse(readFileSync(join(root, 'messages', `${lang}.json`), 'utf8'))
      for (let i = 0; i < 3; i++) {
        const path = `${list}/no-such-${randomBytes(6).toString('hex')}`
        const response = await ask(path)
        expect(response.status, path).toBe(404)
        expect(await response.text(), path).toContain(`<title>${messages.notFound.metaTitle} | WSLATL</title>`)
      }
    }
    // A real one is still served, from what the build made.
    expect((await ask('/games/minecraft')).status).toBe(200)
    expect((await ask('/es/legal/privacy')).status).toBe(200)
    expect(filesUnder(server).filter((file) => !before.has(file))).toEqual([])
  }, 120_000)

  it('is kept nowhere, in any form Next reads as that page, so it leaves nothing in memory either', async () => {
    // Next drew each of these as the list's own page and kept a note of it
    // in memory that nothing clears, the whole address in it: up to 16 KB
    // for every new address. Such a page went out with s-maxage and
    // x-nextjs-cache: MISS. The 404 page (app/global-not-found.tsx), which
    // keeps nothing, goes out with no-store, and so does the plain 404 under
    // /_next/.
    const build = readFileSync(join(root, '.next', 'BUILD_ID'), 'utf8').trim()
    const forms: [string, string, Record<string, string>?][] = [
      ['GET', `/games/${madeUp()}`],
      ['GET', `/es/games/${madeUp()}`],
      ['GET', `/fr/legal/${madeUp()}`],
      ['GET', `/de/partners/${madeUp()}`],
      ['HEAD', `/pt/games/${madeUp()}`],
      ['GET', `/legal/${madeUp()}${'x'.repeat(4000)}`],
      ['GET', `/games/${madeUp()}.rsc`],
      ['GET', `/es/legal/${madeUp()}.prefetch.rsc`],
      ['GET', `/games/${madeUp()}%25`],
      ['GET', `/es/games/${madeUp()}%25`],
      ['GET', `/partners/${madeUp()}.png`],
      ['GET', `/es/partners/${madeUp()}.webp`],
      ['GET', `/_next/games/${madeUp()}`],
      ['GET', `/_next/legal/${madeUp()}`],
      ['GET', `/_next/partners/${madeUp()}`],
      // Next hands the proxy a data address of this build as the page itself.
      ['GET', `/_next/data/${build}/games/${madeUp()}.json`],
      ['GET', `/_next/data/${build}/es/legal/${madeUp()}.json`],
      ['GET', `/games/${madeUp()}`, { rsc: '1' }],
      ['GET', `/de/games/${madeUp()}`, { rsc: '1', 'next-router-prefetch': '1' }],
      ['GET', `/partners/${madeUp()}`, { rsc: '1', 'next-router-prefetch': '1', 'next-router-segment-prefetch': '/_tree' }],
    ]
    for (const [method, path, headers = {}] of forms) {
      const label = `${method} ${path.slice(0, 60)} ${JSON.stringify(headers)}`
      let response = await raw(site.base, method, path, headers)
      // An RSC request is asked again with the hash of its headers (?_rsc=), as Next tells the client router to.
      if (response.status === 307 && headers.rsc) response = await raw(site.base, method, String(response.headers.location), headers)
      // Every form is a 404, the RSC ones too: app/global-not-found.tsx answers an address no route
      // matches with a 404 status (the old catch-all page sent its RSC form as a 200).
      expect(response.status, label).toBe(404)
      expect(String(response.headers['cache-control']), label).toMatch(/no-store/)
      expect(response.headers['x-nextjs-cache'], label).toBeUndefined()
    }
    // A real one is still the page the build made, read from the build.
    for (const path of ['/games/minecraft', '/es/legal/privacy', `/de/partners/${partners[0].slug}`, '/games/minecraft.rsc']) {
      const response = await raw(site.base, 'GET', path)
      expect(response.status, path).toBe(200)
      expect(response.headers['x-nextjs-cache'], path).toBe('HIT')
    }
  }, 120_000)
})

describe('an address the framework hands to a page with no language', () => {
  it('is a 404, never a 500 with a stack trace in the log', async () => {
    // The proxy reads /es.rsc as /es and /og.rsc as the share card, and
    // gives neither a language; the framework then renders the home page
    // with "es.rsc" for its language, whose words do not exist.
    for (const path of ['/_next', '/es.rsc', '/fr.rsc', '/og.rsc', '/api.rsc', '/admin.rsc', '/robots.txt.rsc', '/company.json.rsc', '/icon-192.png.rsc']) {
      expect((await ask(path)).status, path).toBe(404)
    }
    expect(site.log()).not.toMatch(/MISSING_MESSAGE/)
  })

  it('cannot be decoded, and is sent to our 404 page in its own language, with every header, never to a bare error', async () => {
    // (/en/%ff goes to /%ff first: next.config.mjs's own redirect from /en/
    // answers before the proxy, and then this.)
    for (const [path, target] of [
      ['/%ff', '/broken-address'],
      ['/%C0%AF', '/broken-address'],
      ['/es/%E0%A4%A', '/es/broken-address'],
      ['/de/games/%ff', '/de/broken-address'],
      ['/admin/%ff', '/admin/broken-address'],
    ] as const) {
      const response = await raw(site.base, 'GET', path)
      expect(response.status, path).toBe(307)
      expect(response.headers.location, path).toBe(`https://wslatl.com${target}`)
    }
    for (const [path, admin] of [
      ['/broken-address', false],
      ['/es/broken-address', false],
      ['/admin/broken-address', true],
    ] as const) {
      const response = await ask(path)
      expect(response.status, path).toBe(404)
      expect(headerProblems(response.headers, { admin, page: true }), path).toEqual([])
    }
  })
})

describe('the secrets', () => {
  it('reach GitHub only as the token, in the header, at the address in the settings', () => {
    expect(github.seen.length).toBeGreaterThan(0)
    for (const request of github.seen) expect(request.authorization).toBe(`Bearer ${site.secrets[3]}`)
  })

  it('are in no answer the site gave, and nowhere in what the server printed', () => {
    expect(answers.length).toBeGreaterThan(50)
    for (const secret of site.secrets) {
      expect(answers.filter((answer) => answer.includes(secret)).map((answer) => answer.split('\n')[0])).toEqual([])
      expect(site.log().includes(secret)).toBe(false)
    }
  })
})

describe('a session secret that is too short', () => {
  it('keeps the admin off, and is named in the log as the server starts', async () => {
    const short = await startSite({ ADMIN_SESSION_SECRET: 'x'.repeat(31) })
    try {
      // Before any visit to /admin: the check runs at start-up.
      expect(short.log()).toMatch(/ADMIN_SESSION_SECRET is shorter than 32 characters/)
      expect((await fetch(`${short.base}/admin/login`)).status).toBe(404)
      expect((await fetch(`${short.base}/admin/api/login`, { method: 'POST', headers: { origin: short.base, 'content-type': 'application/json' }, body: '{}' })).status).toBe(404)
    } finally {
      await short.stop()
    }
  }, 120_000)
})
