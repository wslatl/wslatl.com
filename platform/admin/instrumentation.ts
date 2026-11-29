/**
 * The admin's part of the app's instrumentation.ts, which Next runs once as
 * the server starts. The admin's settings are checked there, so a problem
 * with one (a session secret shorter than 32 characters, a hash not made by
 * npm run admin:hash, a missing token) is in the log from the first moment,
 * not only after the first visit to /admin. Until it is fixed every admin
 * page and route answers 404, and the rest of the site runs as usual. Next's
 * errors for a router state header it cannot read are kept out of the log
 * from then on (quietRouterStateErrors).
 *
 * On the shared password, instrumentation.ts at the app's root is one line:
 *
 *   export { register } from '@/platform/admin/instrumentation'
 *
 * An app with its own accounts, or with a register() of its own, calls
 * serverStarting(), quietRouterStateErrors() and then its own admin's
 * settings() in it (README.md has the lines). The admin is loaded only once
 * serverStarting() says so, so nothing of it reaches the Edge build.
 */

/** True in the server Next starts; false in the Edge runtime, and while `next build` runs. */
export function serverStarting(): boolean {
  return process.env.NEXT_RUNTIME === 'nodejs' && process.env.NEXT_PHASE !== 'phase-production-build'
}

/**
 * Next's own words, as it throws them, for a Next-Router-State-Tree header
 * it cannot read (next/dist/server/app-render/parse-and-validate-flight-router-state.js).
 * Anyone can send such a header to any page Next renders on request: every
 * admin page, every made-up address, /_next/ ones included. Next answers
 * 500, with every security header, and logs the error twice with its
 * stack, so a flood of such requests would bury what the owner reads the
 * log for. The proxy cannot turn them away: Next takes the header off
 * before the proxy runs and puts it back after, and the proxy never sees
 * /_next/. So the answer stays Next's 500, and only the log is spared.
 */
const routerStateErrors = new Set([
  'The router state header was sent but could not be parsed.',
  'The router state header was too large.',
  'Multiple router state headers were sent. This is not allowed.',
])

// Marks the wrapper itself, since Next may load this module more than once
// in one server, and console.error must be wrapped only once.
const quiet = Symbol.for('wslatl.admin.quietRouterStateErrors')

/**
 * Keeps Next's errors for a router state header it cannot read (above) out
 * of the server's log: a console.error that carries one of them is dropped,
 * and every other goes on as it was, the same words as plain text included.
 * register() calls it as the server starts; an app with a register() of its
 * own calls it there. The test app's smoke run sends such headers to a
 * built app and reads its log, so a Next that words them otherwise fails
 * there.
 */
export function quietRouterStateErrors(): void {
  const error: typeof console.error & { [quiet]?: true } = console.error
  if (error[quiet]) return
  const wrapper = (...args: unknown[]) => {
    if (args.some((arg) => arg instanceof Error && routerStateErrors.has(arg.message))) return
    error.apply(console, args)
  }
  console.error = Object.assign(wrapper, { [quiet]: true as const })
}

/** Checks the ready-made admin's settings as the server starts, and logs what is wrong, once. */
export async function register(): Promise<void> {
  if (!serverStarting()) return
  quietRouterStateErrors()
  const { admin } = await import('./app')
  // An app with its own accounts checks its own admin instead (above).
  if (admin.app.auth === 'password') await admin.settings()
}
