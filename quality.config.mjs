// The key pages and budget numbers the quality gate checks (scripts/quality/,
// later platform/quality/; README there). The standard is
// operations/standards/web.md, section 7. Run it against a build started on
// the base address: npm run quality -- <lighthouse | axe | browsers | bundle>.
export default {
  base: 'http://localhost:3100',
  // The pages Lighthouse audits, as before, in every browser and width, and in
  // both colour schemes for axe. The Accessibility workflow's own script
  // still checks one page of every kind in all five languages.
  pages: ['/', '/pricing', '/games', '/games/minecraft', '/partners', '/brand', '/legal/privacy'],
  bundle: {
    // First-load JavaScript per route, uncompressed bytes, from the build's
    // .next/diagnostics/route-bundle-stats.json.
    // Set just above the sizes of the build at the time: under 1 percent of room.
    firstLoadJs: {
      '/[locale]': 645_000,
      '/[locale]/brand': 645_000,
      '/[locale]/partners': 645_000,
      '/[locale]/partners/[slug]': 645_000,
      '/[locale]/games': 635_000,
      '/[locale]/pricing': 630_000,
      '/[locale]/games/[slug]': 630_000,
      '/[locale]/legal': 630_000,
      '/[locale]/legal/[slug]': 630_000,
      '/[locale]/[...rest]': 625_000,
      '/admin': 590_000,
      '/admin/[...missing]': 590_000,
      '/admin/login': 590_000,
      '/admin/updates': 590_000,
      '/_not-found': 470_000,
    },
  },
  lighthouse: {
    // What lighthouserc.json held: page weight, and layout shift tighter than
    // the standard's 0.1.
    totalByteWeight: 600_000,
    cls: 0.05,
  },
}
