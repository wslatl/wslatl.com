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
      '/[locale]': 594_000,
      '/[locale]/brand': 588_000,
      '/[locale]/partners': 588_000,
      '/[locale]/partners/[slug]': 588_000,
      '/[locale]/games': 577_000,
      '/[locale]/pricing': 574_000,
      '/[locale]/games/[slug]': 573_000,
      '/[locale]/legal': 573_000,
      '/[locale]/legal/[slug]': 573_000,
      // Kit v0.4's admin (the sidebar and its UI) is about 31 kB more; behind the login.
      // Kit v0.4.13 adds about 1.8 kB more (625.0 kB measured).
      '/admin': 627_000,
      '/admin/[...missing]': 627_000,
      '/admin/login': 627_000,
      '/admin/updates': 627_000,
      '/_not-found': 470_000,
    },
  },
  lighthouse: {
    // What lighthouserc.json held: page weight, and layout shift tighter than
    // the standard's 0.1.
    totalByteWeight: 600_000,
    cls: 0.05,
    knownMisses: [
      {
        path: '/partners',
        // Median 3.1 to 3.4 s in CI against 2.5 s, score 88. Lighthouse's
        // estimate for an image LCP counts every picture loaded before the
        // first banner paints. Tracked in PLAN.md (the /partners LCP item);
        // these numbers keep it from getting worse meanwhile.
        lcpMs: 3600,
        performance: 0.85,
        why: 'Image LCP on the partner banners, tracked in PLAN.md until fixed',
      },
    ],
  },
}
