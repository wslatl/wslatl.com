// WebKit upgrades http://localhost requests to https when the page's policy
// has upgrade-insecure-requests, so the browser check fails against an app
// served over plain HTTP. The browser job alone may leave the directive out;
// no other build can (csp.mjs fails the release check if one does).

/**
 * True only in GitHub Actions (GITHUB_ACTIONS and CI both exactly "true")
 * with the browser job's QUALITY_PLAIN_HTTP exactly "1". CI alone is too
 * common a setting: a server's panel or a build could have it. Apps call
 * withoutUpgrade and never read the variables themselves.
 * @param {Record<string, string | undefined>} [env]
 */
export const plainHttp = (env = process.env) => env.GITHUB_ACTIONS === 'true' && env.CI === 'true' && env.QUALITY_PLAIN_HTTP === '1'

/** The directive's name, whatever its case. @param {string} directive */
export const isUpgrade = (directive) => directive.trim().split(/\s+/)[0]?.toLowerCase() === 'upgrade-insecure-requests'

/**
 * The policy without upgrade-insecure-requests when plainHttp is true, and
 * unchanged otherwise. Nothing else in it is touched.
 * @param {string} policy
 * @param {Record<string, string | undefined>} [env]
 */
export const withoutUpgrade = (policy, env = process.env) =>
  plainHttp(env)
    ? policy
        .split(';')
        .filter((directive) => !isUpgrade(directive))
        .join(';')
    : policy
