# Sitemap

The sitemap every WSLATL app serves, with one look: `/sitemap.xml` opened in a browser is a branded page (a caption, then each page as a striped row with its address, its date and its languages), in light and dark. Search engines read the same file as plain XML and ignore the stylesheet.

It is written by hand rather than with Next's `app/sitemap.ts`, which cannot carry the `<?xml-stylesheet?>` line. Chrome stopped running XSLT in version 158, so the stylesheet is CSS only.

## In an app

Three small files. The entries are the ones `createSeo(...).sitemap(pages)` already makes (`i18n/seo.ts`), so the sitemap and each page's own hreflang tags list the same set: a page with no translation lists no language that has no address of its own, and every entry ends with x-default.

`app/sitemap.xml/route.ts`:

```ts
import { createSitemapRoute } from '../../platform/sitemap'
import { seo } from '@/lib/metadata'

export const { GET } = createSitemapRoute(() => seo.sitemap(pages.map((page) => ({ ...page, languages: locales }))))
```

An app that reads data on each request (the status page's incidents, say) adds `export const dynamic = 'force-dynamic'` in the same file. `lastModified`, `changeFrequency` and `priority` on an entry are written when given and left out when not.

`app/sitemap.css/route.ts`:

```ts
import { createSitemapCssRoute } from '../../platform/sitemap'

export const { GET } = createSitemapCssRoute({ title: 'WSLATL: pages in the sitemap' })
```

The title is the caption above the list, and the only words in the stylesheet (the rest is language codes and dates). Leave it out for "WSLATL sitemap". The stylesheet is `platform/sitemap/sitemap.css`, read once per process, and served as `text/css` (the app's `nosniff` header would stop a browser using it as anything else).

Remove the old `app/sitemap.ts`, and keep `/sitemap.xml` in robots.txt as it was. The language proxy already lets `/sitemap.xml` and `/sitemap.css` through with no language prefix.

## The Content-Security-Policy

A stylesheet loaded from an `xml-stylesheet` line is held to the document's `style-src`, so the sitemap needs its own policy, `SITEMAP_CSP` (`default-src 'none'; style-src 'self'`), which the route sets. But a header from `next.config` wins over a route's, and two policies on one response would both apply. So the app's `headers()` must leave `/sitemap.xml` out of its site-wide policy, as it does for the admin:

```js
{ source: '/((?!admin(?:/|$)|sitemap[.]xml$).*)', headers: [{ key: 'Content-Security-Policy', value: publicPolicy }] },
{ source: '/sitemap.xml', headers: [{ key: 'Content-Security-Policy', value: "default-src 'none'; style-src 'self'" }] },
```

`next.config.mjs` is plain JavaScript and cannot import the kit's TypeScript, so it writes the policy out, as the status page does; a test in the app can compare it with `SITEMAP_CSP`. `/sitemap.css` can stay under the site's policy.

## What the XML has

`sitemapXml(entries)` returns the text: the declaration, the stylesheet line, then a `url` for each entry with `loc`, and when it has them `lastmod`, `changefreq`, `priority` and an `xhtml:link rel="alternate" hreflang` for each language in `alternates.languages`. Every address and value is escaped (`& < > " '`), and characters XML cannot hold are dropped. An invalid date is left out.

## Files

| File | What it is |
| --- | --- |
| `index.ts` | `sitemapXml`, `createSitemapRoute`, `createSitemapCssRoute`, `sitemapCss`, `xmlEscape`, `SITEMAP_CSP`, `SITEMAP_CSS_PATH`. |
| `sitemap.css` | The look, from billing's. Colours are custom properties on `urlset`, with a `prefers-color-scheme: dark` set. Every text and background pair is at least 4.5 to 1, which `tests/sitemap/sitemap.test.ts` measures. |
