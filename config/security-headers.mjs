// The site's security headers. next.config.mjs sends securityHeaders with
// every response and the public Content Security Policy with every one
// outside the admin. The admin's own, stricter policy is the kit's
// (adminPolicy in platform/admin/proxy.ts), which proxy.ts gives it.
//
// No page allows inline scripts it does not name ('unsafe-inline'), though
// Next writes each page's data into it as inline scripts:
//
//   - Every public page is built ahead of time, the same for everyone, so
//     proxy.ts sends each one the public policy with that page's own scripts
//     named by hash (platform/csp/README.md). The few drawn for each request
//     (the careers pages, the 404, where a missing picture lands too) get a
//     nonce instead.
//   - The admin's pages are rendered for each request, hold the session, and
//     show text from GitHub (the release notes). Each one gets a fresh nonce
//     (the kit's secureRequest, in proxy.ts), for its styles as well.
//   - Everything else (routes, refusals) has no inline script to run,
//     and gets the public policy as it is.
//
// tests/http and the ZAP scan in .github/workflows/security.yml check them.

/** Sent with every response, the admin's included. */
export const securityHeaders = [
  // No looking up the names of other sites a page links to before anyone clicks.
  { key: 'X-DNS-Prefetch-Control', value: 'off' },
  // Two years, every subdomain, and ready for the browsers' preload list.
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  // Cross-origin on purpose: every app's emails, link previews and other sites
  // show our pictures. ownOriginOnly takes it back for the admin and the API.
  { key: 'Cross-Origin-Resource-Policy', value: 'cross-origin' },
]

/** For the admin and the API, which nothing outside the site has a reason to load. After securityHeaders, since the later rule wins. */
export const ownOriginOnly = ['/admin', '/admin/:path*', '/api/:path*'].map((source) => ({
  source,
  headers: [{ key: 'Cross-Origin-Resource-Policy', value: 'same-origin' }],
}))

/**
 * Cloudflare Web Analytics, the one script from another host, and only on the
 * public pages (proxy.ts). Cloudflare adds it on the way to a browser, so no
 * build has it. The slash at the end allows every version under that path and
 * nothing else on the host. It reports to this site's own /cdn-cgi/rum, so
 * connect-src stays 'self'.
 */
export const cloudflareAnalytics = 'https://static.cloudflareinsights.com/beacon.min.js/'

/**
 * The policy of everything outside the admin.
 * @param {string} [scripts] the script sources: a page's own, from the kit's proxy
 */
export function publicPolicy(scripts = "'self'") {
  return [
    "default-src 'self'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    // No page has a style attribute or element, apart from Next's own 500
    // page, which then shows plain. `next dev` adds its own.
    `style-src 'self'${process.env.NODE_ENV === 'development' ? " 'unsafe-inline'" : ''}`,
    `script-src ${scripts}`,
    "connect-src 'self'",
    "frame-ancestors 'none'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    // The browser check's build leaves this out through the kit's withoutUpgrade
    // (next.config.mjs, proxy.ts); nothing here reads the environment for it.
    'upgrade-insecure-requests',
  ].join('; ')
}
