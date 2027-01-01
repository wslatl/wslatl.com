import createNextIntlPlugin from 'next-intl/plugin'
import shortLinks from './config/links.json' with { type: 'json' }
import { ownOriginOnly, publicPolicy, securityHeaders } from './config/security-headers.mjs'
import { adminHeaders, buildInfoEnv } from './platform/admin/next.mjs'
import { withoutUpgrade } from './platform/quality/plain-http.mjs'

const legalSlugs = [
  'privacy',
  'terms',
  'acceptable-use',
  'refund',
  'sla',
  'dmca',
  'abuse',
  'account-credit',
  'supporter-terms',
  'subprocessors',
  'backups',
]

/** The pictures under public/email/, which every app's emails load from here. */
const emailPictures = ['wslatl-wide-dark.png', 'wslatl-mark.png', 'social-tiktok.png', 'social-youtube.png', 'social-instagram.png', 'social-x.png']

/** @satisfies {import('next').NextConfig} */
const nextConfig = {
  poweredByHeader: false,
  // A picture's address in these folders keeps its path through proxy.ts,
  // which cannot tell a real file from a missing one. By this point the real
  // files have been served, so what is left gets a language and reaches our
  // 404 page. Without it "brand" is taken for a language and the root layout
  // rejects it, with nothing above it to show our page. The same folders as
  // i18n/routing.ts: tests/error-pages.test.ts checks they agree.
  async rewrites() {
    return {
      afterFiles: ['/clients/', '/owners/', '/email/', '/brand/', '/partners/'].map((folder) => ({
        source: `${folder}:path*`,
        destination: `/en${folder}:path*`,
      })),
    }
  },
  // This folder, always. The updater builds each release in a folder inside
  // the uploaded copy of the site, and Next would otherwise take the outer
  // package-lock.json as the workspace root (and warn about it).
  turbopack: {
    root: import.meta.dirname,
    // The icons as server markup (components/ui/icons.tsx), not lucide's Client Components.
    resolveAlias: { 'lucide-react': './components/ui/icons.tsx' },
  },
  // What this build is, for the admin's Updates page: the release the
  // updater built it from (SITE_RELEASE) and its commit (SITE_COMMIT), from
  // the kit (platform/admin/next.mjs). Only those two: anything named here
  // is copied into the build, so no setting that is secret ever goes here.
  env: buildInfoEnv(),
  images: {
    // Every image in /public is already exported at its display size (see
    // README), so there is nothing left for a runtime optimizer to do.
    unoptimized: true,
  },
  experimental: {
    // An address no route matches is answered by app/global-not-found.tsx, a
    // whole document drawn on the server in the visitor's language, instead
    // of the framework's error shell with an empty body (platform/i18n/README.md,
    // "The 404 page's server render"). Experimental in Next 16.5: look at it
    // again with each Next upgrade.
    globalNotFound: true,
    // What Next renders while the site runs is kept in memory, never on the
    // disk. A game, a legal document or a partner has its address made up by
    // whoever asks (/games/anything, in every language), and Next kept each
    // 404 it drew there as files under .next/server, about 126 KB each and
    // for good, so a flood of made-up addresses filled the server's disk,
    // and a server over its disk limit is stopped by Pterodactyl. Memory is
    // no limit on such a flood either: beside its cache, Next keeps a note
    // of every such page it draws, the whole address in it, until the server
    // stops. So no made-up slug reaches those pages at all: proxy.ts sends
    // it to the 404 page (app/global-not-found.tsx), which keeps nothing. The pages the build
    // made are read from the build as before; tests/http checks that made-up
    // addresses write nothing and are kept nowhere.
    isrFlushToDisk: false,
    // Next holds the body of every request the proxy sees in memory, 10 MB by
    // default, before any route checks who sent it. The admin takes 4 KB at
    // most and nothing else here takes a body, so 64 KB is plenty; past it
    // Next keeps only the first 64 KB and the route turns that away.
    proxyClientMaxBodySize: 64 * 1024,
  },
  async headers() {
    return [
      {
        source: '/:path*',
        headers: securityHeaders,
      },
      ...ownOriginOnly,
      // The public policy everywhere but the admin, whose pages get a
      // stricter one with a nonce of their own from the kit's proxy
      // (proxy.ts), which also puts each public page's own in place of
      // this. Two policies on one page would both apply, and the scan
      // would rightly flag the looser one.
      // The kit's withoutUpgrade leaves upgrade-insecure-requests out only for the browser
      // check's build in GitHub Actions, which serves plain HTTP on localhost. No server
      // build gets it, and npm run quality -- csp checks that.
      // Not on /sitemap.xml, which keeps the policy of its own (below): a header
      // from here would beat the route's, and the stylesheet it loads needs it.
      {
        source: '/((?!admin(?:/|$)|sitemap[.]xml$).*)',
        headers: [{ key: 'Content-Security-Policy', value: withoutUpgrade(publicPolicy()) }],
      },
      // The styled sitemap's policy, the kit's SITEMAP_CSP written out, since this
      // file can't import the kit's TypeScript; tests/seo.test.ts keeps the two equal.
      { source: '/sitemap.xml', headers: [{ key: 'Content-Security-Policy', value: "default-src 'none'; style-src 'self'" }] },
      // The pictures every app's emails load (the kit appends ?v= and bumps it
      // when a file changes), so mail clients and proxies may keep them for a
      // year without asking again. Only these files: a missing one, or anything
      // else under /email/, answers our 404, which no cache may keep.
      {
        source: `/email/:file(${emailPictures.map((name) => name.replaceAll('.', '\\.')).join('|')})`,
        headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }],
      },
      // The admin is for the owner only: never indexed, wherever a link to
      // it turns up. robots.txt leaves it out on purpose: a disallowed page
      // is never fetched, so its noindex would never be seen.
      ...adminHeaders(),
    ]
  },
  async redirects() {
    // cwgaming32 left on 2026-11-29; VulnRadar is WSLATL's own since 2026-12-20 (the home page's Also from WSLATL).
    const formerPartners = ['cwgaming32', 'vulnradar']
    // Neither of the first two can be hosted by a third party (EA runs
    // Battlefield 2042 Portal servers; Hell Let Loose servers are only rented
    // through its licensed partners). Muck was taken off the list on 2026-12-25,
    // the last three on 2026-12-28.
    const formerGames = ['battlefield-2042-portal', 'hell-let-loose', 'muck', 'grounded', 'no-more-room-in-hell', 'atlas']
    const moved = [
      // Legal documents moved from the site root to /legal on 2026-09-19. Old
      // links live on in emails, forms, the billing portal, and search results,
      // so every old path keeps working. tests/links.test.ts checks this list
      // covers every document in data/legal.ts.
      ...legalSlugs.map((slug) => ({ source: `/${slug}`, destination: `/legal/${slug}`, permanent: true })),
      // This page always described BeamMP; the old slug was a leftover.
      { source: '/games/rust-console', destination: '/games/beammp', permanent: true },
      // Games no longer offered go to the list.
      ...formerGames.map((slug) => ({ source: `/games/${slug}`, destination: '/games', permanent: true })),
      // Partners who are no longer one: their profile goes to the list.
      ...formerPartners.map((slug) => ({ source: `/partners/${slug}`, destination: '/partners', permanent: true })),
      // The old logo's SVG icon went with it on 2026-11-07. The new logo ships
      // as pictures only, so anything that kept the address gets the PNG icon.
      { source: '/favicon.svg', destination: '/icon-192.png', permanent: true },
    ]
    return [
      ...moved,
      // The same moves under /en, straight to where they end: otherwise
      // /en/privacy goes to /privacy and only then to /legal/privacy, a chain
      // search engines follow less willingly than one hop.
      ...moved.map((rule) => ({ ...rule, source: `/en${rule.source}` })),
      // And in the other languages, to that language's list.
      ...formerPartners.map((slug) => ({ source: `/:locale([a-z]{2})/partners/${slug}`, destination: '/:locale/partners', permanent: true })),
      ...formerGames.map((slug) => ({ source: `/:locale([a-z]{2})/games/${slug}`, destination: '/:locale/games', permanent: true })),
      // Google once read the price units in a page's data ("/mo)") as addresses
      // and still asks for them. Each goes to its language's pricing page.
      ...Object.entries({ '/mo\\)': '/pricing', '/mois': '/fr/pricing', '/mes': '/es/pricing', '/Monat': '/de/pricing' }).map(([source, destination]) => ({ source, destination, permanent: true })),
      // English is served at the plain paths (proxy.ts rewrites them),
      // so /en/... would be a second address for the same page.
      { source: '/en', destination: '/', permanent: true },
      // Not after the proxy has handed an address on under /en (it sets this
      // header): an address with %25 or %2f in it would come back here and
      // be sent to itself, round and round, instead of to the 404 page.
      {
        source: '/en/:path*',
        missing: [{ type: 'header', key: 'x-next-intl-locale' }],
        destination: '/:path*',
        permanent: true,
      },
      // Short links: /billing, /discord, and the rest. Every page links to
      // these paths instead of the panel or profile itself, so a destination
      // changes in config/links.json alone. Temporary on purpose: browsers
      // cache permanent redirects and would keep using an old destination.
      ...Object.values(shortLinks).map(({ path, url }) => ({ source: path, destination: url, permanent: false })),
    ]
  },
}

// next-intl's plugin, outermost, with the site's request config (i18n/request.ts).
const withNextIntl = createNextIntlPlugin('./i18n/request.ts')

export default withNextIntl(nextConfig)
