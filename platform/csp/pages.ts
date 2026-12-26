import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { newNonce } from '../admin/proxy'
import { themeScriptSource } from '../theme/hash.mjs'

/**
 * The public pages' Content-Security-Policy, with no 'unsafe-inline' for
 * scripts. Next writes each page's data into it as inline scripts, and a
 * page is one of two kinds:
 *
 *   - made by the build, the same for everyone: a nonce has to be new for
 *     every request, so its policy names its scripts by hash instead, from
 *     the list platform/csp/hash-inline.mjs writes after the build;
 *   - drawn for each request: a nonce, which Next takes from the request's
 *     own Content-Security-Policy header and puts on every script it writes.
 *
 * createProxy (../i18n/proxy.ts) does all of this for an app that gives it
 * `pagePolicy`. An app with languages of its own calls start() for the
 * request it hands on and finish() for the answer (README.md).
 */

/** The app's policy around the script sources it is given: (scripts) => `default-src 'self'; script-src ${scripts}; ...`. */
export type PagePolicy = (scripts: string) => string

export type PagePolicyOptions = {
  /** NODE_ENV=development unless set. */
  development?: boolean
  /** Each built page's script sources by its address inside the app. The build's own list unless set. */
  hashes?: Record<string, readonly string[]>
}

/**
 * The list the build left. Production cannot do without it: every page would
 * open with its scripts refused, so a build that skipped the step fails here
 * at its first page, which the updater's trial start asks for.
 */
function builtHashes(): Record<string, readonly string[]> {
  try {
    return JSON.parse(readFileSync(join(process.cwd(), '.next', 'inline-scripts.json'), 'utf8'))
  } catch (error) {
    if (process.env.NODE_ENV !== 'production') return {}
    throw new Error('.next/inline-scripts.json is missing or broken. Run node platform/csp/hash-inline.mjs after next build ("postbuild" in package.json).', { cause: error })
  }
}

/**
 * The address Next finds a page by: /en/pric%69ng and /en/pricing/ are
 * /en/pricing. An encoded slash stays one (decodeURI): /en/legal%2Fterms is
 * no page, and Next answers it with the 404, never the page's own scripts.
 */
function pageAt(pathname: string): string {
  const path = pathname.replace(/(?<=.)\/$/, '')
  try {
    return decodeURI(path)
  } catch {
    return path
  }
}

export function createPagePolicy(policy: PagePolicy, { development = process.env.NODE_ENV === 'development', hashes }: PagePolicyOptions = {}) {
  let list = hashes
  const pages = () => (list ??= builtHashes())
  // Next answers a page that fails with the error page the build made, on the policy the page had.
  const errorPage = () => pages()['/_global-error'] ?? []
  return {
    /** The policy for the request handed on to a page, as its Content-Security-Policy header: a new nonce for the page to use. */
    start(): string {
      // React's debugging tools need eval(), and the dev server adds scripts of its own.
      if (development) return policy("'self' 'unsafe-inline' 'unsafe-eval'")
      return policy(["'self'", `'nonce-${newNonce()}'`, ...new Set([themeScriptSource, ...errorPage()])].join(' '))
    },
    /**
     * Puts the policy on the answer, for the page at `pathname` inside the
     * app (/en/pricing): its own scripts by hash when the build made it, or
     * `started`, what start() gave. A page's own fetch (Sec-Fetch-Mode:
     * cors), as Next makes ahead of every link in view, opens no document,
     * so it is spared the hashes, several kilobytes a page, and no shared
     * cache may keep that answer for a visitor who does open one.
     */
    finish<Answer extends Response>(request: Request, answer: Answer, pathname: string, started: string): Answer {
      const path = pageAt(pathname)
      const scripts = !development && Object.hasOwn(pages(), path) ? pages()[path] : undefined
      const fetched = request.headers.get('sec-fetch-mode') === 'cors'
      answer.headers.set('Content-Security-Policy', scripts && !fetched ? policy(["'self'", ...new Set([...scripts, ...errorPage()])].join(' ')) : started)
      if (scripts && fetched) answer.headers.set('Cache-Control', 'private, no-cache')
      return answer
    },
  }
}
