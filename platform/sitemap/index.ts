import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import type { MetadataRoute } from 'next'

/**
 * The sitemap every WSLATL app serves: /sitemap.xml, written by hand rather
 * than with Next's sitemap file, which cannot carry the stylesheet line that
 * makes it readable in a browser, and /sitemap.css, the one look they all
 * share. Chrome stopped running XSLT in version 158, so the stylesheet is CSS.
 *
 * The entries are the ones createSeo(...).sitemap(pages) makes (i18n/seo.ts):
 * a page in each language it is written in, each listing those languages and
 * x-default. This file only writes them down, so the sitemap and the page's
 * own hreflang tags can never disagree, and a page with no translation lists
 * no language that has no address of its own.
 */

/** Where the stylesheet is served from. The xml-stylesheet line names it, so a sitemap and its stylesheet share an origin. */
export const SITEMAP_CSS_PATH = '/sitemap.css'

/**
 * The sitemap's own Content-Security-Policy. A stylesheet loaded from an
 * xml-stylesheet line is held to the document's style-src, and the file has
 * nothing else to load. An app puts it on /sitemap.xml in next.config, where
 * it replaces the site's (a header there wins over a route's, and two
 * policies on one response would both apply), and leaves the sitemap out of
 * the site's own: see README.md.
 */
export const SITEMAP_CSP = "default-src 'none'; style-src 'self'"

/** The sitemap's stylesheet as the kit ships it, read once. In an app it is under platform/, in the kit's own repository under kit/. */
let stylesheet: string | undefined

function readStylesheet(): string {
  if (stylesheet) return stylesheet
  const cwd = process.cwd()
  try {
    stylesheet = readFileSync(join(cwd, 'platform', 'sitemap', 'sitemap.css'), 'utf8')
  } catch {
    stylesheet = readFileSync(join(cwd, 'kit', 'sitemap', 'sitemap.css'), 'utf8')
  }
  return stylesheet
}

/** True for a character XML 1.0 cannot carry at all, escaped or not: a control character other than tab, line feed and carriage return, or U+FFFE and U+FFFF. */
function notXml(char: string): boolean {
  const code = char.codePointAt(0) ?? 0
  return (code < 0x20 && code !== 0x09 && code !== 0x0a && code !== 0x0d) || code === 0xfffe || code === 0xffff
}

/** Text for an element or an attribute: the five characters XML reserves are escaped, and the ones it cannot hold at all are dropped. */
export function xmlEscape(text: string): string {
  return Array.from(text)
    .filter((char) => !notXml(char))
    .join('')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;')
}

/** A date as the sitemap writes it, or undefined for one that is not a date. */
function lastmod(value: string | Date | undefined): string | undefined {
  if (value === undefined) return undefined
  if (value instanceof Date) return Number.isNaN(value.getTime()) ? undefined : value.toISOString()
  return value === '' ? undefined : value
}

/**
 * The stylesheet, with the caption an app gives it: "WSLATL billing panel:
 * pages in the sitemap". Without a title the kit's own, "WSLATL sitemap",
 * stays. The only words the stylesheet has, so it is the app's to translate
 * or leave in English; nothing else in it needs it.
 */
export function sitemapCss(title?: string): string {
  const css = readStylesheet()
  if (title === undefined) return css
  // A CSS string: a backslash, a quote or a line break would end it early.
  const safe = Array.from(title)
    .map((char) => ((char.codePointAt(0) ?? 0) < 0x20 || char === '\u007f' ? ' ' : char === '\\' || char === '"' ? `\\${char}` : char))
    .join('')
  return css.replace('content: "WSLATL sitemap";', () => `content: "${safe}";`)
}

/**
 * The sitemap as XML: the declaration, the stylesheet line, then one `url`
 * for each entry with its `loc`, and when it has them `lastmod`,
 * `changefreq`, `priority` and an `xhtml:link rel="alternate"` for each
 * language in `alternates.languages`, in the order they were given. Every
 * address and value is escaped.
 */
export function sitemapXml(entries: MetadataRoute.Sitemap): string {
  const urls = entries.map((entry) => {
    const modified = lastmod(entry.lastModified)
    const languages = Object.entries(entry.alternates?.languages ?? {}).filter(
      (language): language is [string, string] => typeof language[1] === 'string',
    )
    return [
      '  <url>',
      `    <loc>${xmlEscape(entry.url)}</loc>`,
      ...(modified ? [`    <lastmod>${xmlEscape(modified)}</lastmod>`] : []),
      ...(entry.changeFrequency ? [`    <changefreq>${xmlEscape(entry.changeFrequency)}</changefreq>`] : []),
      ...(entry.priority === undefined ? [] : [`    <priority>${entry.priority}</priority>`]),
      ...languages.map(
        ([hreflang, href]) => `    <xhtml:link rel="alternate" hreflang="${xmlEscape(hreflang)}" href="${xmlEscape(href)}"/>`,
      ),
      '  </url>',
    ].join('\n')
  })
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    `<?xml-stylesheet type="text/css" href="${SITEMAP_CSS_PATH}"?>`,
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n')
}

export type SitemapEntries = () => MetadataRoute.Sitemap | Promise<MetadataRoute.Sitemap>

/**
 * The route for /sitemap.xml:
 *
 *   // app/sitemap.xml/route.ts
 *   export const { GET } = createSitemapRoute(() => seo.sitemap(pages))
 *
 * Served as application/xml with the sitemap's own policy (SITEMAP_CSP).
 * An app whose pages are all known at build time gets a file written by the
 * build; one that reads data on each request adds
 * `export const dynamic = 'force-dynamic'` beside it.
 */
export function createSitemapRoute(entries: SitemapEntries): { GET: () => Promise<Response> } {
  return {
    GET: async () =>
      new Response(sitemapXml(await entries()), {
        headers: {
          'Content-Type': 'application/xml; charset=utf-8',
          'Content-Security-Policy': SITEMAP_CSP,
        },
      }),
  }
}

/**
 * The route for /sitemap.css, as text/css (the app's nosniff header would
 * stop a browser using it as anything else):
 *
 *   // app/sitemap.css/route.ts
 *   export const { GET } = createSitemapCssRoute({ title: 'WSLATL: pages in the sitemap' })
 */
export function createSitemapCssRoute({ title }: { title?: string } = {}): { GET: () => Response } {
  return {
    GET: () =>
      new Response(sitemapCss(title), {
        headers: { 'Content-Type': 'text/css; charset=utf-8', 'Cache-Control': 'public, max-age=3600' },
      }),
  }
}
