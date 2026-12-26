import 'server-only'
import { createHash, createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import type { AdminUser } from './auth'
import { readCookie } from './cookies'
import { endSessionId, sessionEnded } from './ended-sessions'
import { adminLimits } from './rate-limit'
import { adminLog, adminResponseHeaders, clientIp, limitKey, whoFrom } from './request'
import type { Env } from './settings'

/**
 * Signing in through WSLATL Access, where staff have accounts of their own
 * (admin.auth "access"): the OAuth 2 authorization code flow with PKCE. The
 * browser ends up with an opaque token, and Access is asked, at most once a
 * minute for each, whose it is and what they may do here. So taking someone's
 * access away there works here within a minute.
 */
export const ACCESS_COOKIE = '__Host-wslatl_access'
/** What a sign-in under way must come back with: `<state>.<PKCE verifier>`. */
export const ACCESS_FLOW_COOKIE = '__Host-wslatl_access_flow'

/** How long an answer from Access is used before it is asked again. */
const FRESH = 60_000
/** While Access cannot be reached, how long after its last answer someone it had let in may stay. */
const OUTAGE = 10 * 60_000
/** While it cannot be reached, how long before it is tried again. */
const RETRY = 15_000
const TIMEOUT = 5000
/** The longest a session here lasts, in seconds, whatever Access says of its token. */
const LONGEST = 12 * 60 * 60

export type AccessSettings = { url: string; id: string; secret: string }

/** Whether .env connects this app to Access. Without ACCESS_URL the shared password is used, as before. */
export const usesAccess = (env: Env): boolean => Boolean(env.ACCESS_URL?.trim())

export function accessSettings(env: Env): { access: AccessSettings | null; problems: string[] } {
  const read = (name: string) => env[name]?.trim() ?? ''
  const problems: string[] = []
  let url = ''
  try {
    const given = new URL(read('ACCESS_URL'))
    // Plain HTTP only on this computer: the secret travels to this address.
    const local = given.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(given.hostname)
    if ((given.protocol === 'https:' || local) && given.href === `${given.origin}/`) url = given.origin
  } catch {
    // Said below.
  }
  if (!url) problems.push('ACCESS_URL is not the https address of Access, with nothing after the host.')
  if (!/^[\w-]{1,100}$/.test(read('ACCESS_CLIENT_ID'))) problems.push('ACCESS_CLIENT_ID is not set, or is not the one Access shows when the app is connected.')
  if (!/^[\w-]{43}$/.test(read('ACCESS_CLIENT_SECRET'))) problems.push('ACCESS_CLIENT_SECRET is not set, or is not the one Access shows when the app is connected.')
  return problems.length ? { access: null, problems } : { access: { url, id: read('ACCESS_CLIENT_ID'), secret: read('ACCESS_CLIENT_SECRET') }, problems }
}

const cookie = (name: string, value: string, seconds: number) => `${name}=${value}; Path=/; Max-Age=${seconds}; HttpOnly; Secure; SameSite=Lax`

function same(a: string, b: string): boolean {
  const [one, other] = [Buffer.from(a), Buffer.from(b)]
  return one.length === other.length && timingSafeEqual(one, other)
}

/** Sends a form to Access as this app. Throws when it cannot be reached or answers with an error of its own. */
async function ask(access: AccessSettings, path: string, form: Record<string, string>): Promise<{ status: number; body: Record<string, unknown> }> {
  const response = await fetch(`${access.url}/oauth/${path}`, {
    method: 'POST',
    headers: { Authorization: `Basic ${Buffer.from(`${access.id}:${access.secret}`).toString('base64')}` },
    body: new URLSearchParams(form),
    redirect: 'error',
    cache: 'no-store',
    signal: AbortSignal.timeout(TIMEOUT),
  })
  if (![200, 400, 401].includes(response.status)) throw new Error(`Access answered ${response.status}`)
  const body: unknown = await response.json()
  if (typeof body !== 'object' || body === null) throw new Error('Access gave an answer that is not an object')
  return { status: response.status, body: body as Record<string, unknown> }
}

const tokenShape = /^[\w-]{20,200}$/

type Held = { token: string; /** When this site made the session, in seconds. */ issued: number; /** When they had last proved to Access who they are, as it was then, in seconds, or 0. */ proved: number }

/**
 * The cookie is `<token>.<issued>.<proved>.<signature>`, signed with the
 * app's secret, so a made-up one is refused here and never costs Access a
 * question, and a copy of a real one is good for LONGEST and no more.
 */
const signature = (access: AccessSettings, signed: string) => createHmac('sha256', access.secret).update(signed).digest('base64url')

function cookieFor(access: AccessSettings, token: string, proved: number): string {
  const signed = `${token}.${Math.floor(Date.now() / 1000)}.${proved}`
  return `${signed}.${signature(access, signed)}`
}

function heldIn(access: AccessSettings, value: string | undefined): Held | null {
  const parts = /^(([\w-]{20,200})\.(\d{1,12})\.(\d{1,12}))\.([\w-]{43})$/.exec(value ?? '')
  if (!parts || !same(parts[5], signature(access, parts[1]))) return null
  const issued = Number(parts[3])
  return Date.now() / 1000 < issued + LONGEST ? { token: parts[2], issued, proved: Number(parts[4]) } : null
}

const idOf = (token: string) => createHash('sha256').update(token).digest('base64url')

type Known = { user: AdminUser | null; /** When they last proved to Access who they are, in seconds, or 0. */ proved: number; /** When Access last answered. */ answered: number; /** When to ask again. */ askAt: number; asking?: Promise<AdminUser | null> }

// On globalThis, because Next may load this module more than once in one server.
const knownKey = Symbol.for('wslatl.admin.accessKnown')
const store = globalThis as typeof globalThis & { [knownKey]?: Map<string, Known> }
const known = () => (store[knownKey] ??= new Map())

/** Forgets every answer, for tests. */
export const forgetAccess = () => known().clear()

/** How far Access's clock may be ahead of this one, in seconds. */
const DRIFT = 60

/** Access's auth_time in whole seconds, or 0 for none, one in the future, or one that is not in seconds. */
const provedIn = (time: unknown, now: number) => (typeof time === 'number' && time > 0 && time <= now / 1000 + DRIFT ? Math.floor(time) : 0)

async function check(access: AccessSettings, token: string, before: Known | undefined): Promise<AdminUser | null> {
  const id = idOf(token)
  try {
    const { status, body } = await ask(access, 'introspect', { token })
    // Anything else, such as a proxy's own answer, says nothing about them: Access is away.
    if (status === 200 ? typeof body.active !== 'boolean' : typeof body.error !== 'string') throw new Error('Access gave an answer that says neither yes nor no')
    if (status !== 200) adminLog('Access refused ACCESS_CLIENT_ID and ACCESS_CLIENT_SECRET, so nobody is signed in. Make new keys in Access.')
    const role = status === 200 && body.active === true ? body.role : null
    const user = typeof body.username === 'string' && (role === 'admin' || role === 'editor') ? { name: body.username, mayUpdate: role === 'admin' } : null
    const now = Date.now()
    for (const [other, { askAt }] of known()) if (askAt < now - OUTAGE) known().delete(other)
    known().set(id, { user, proved: provedIn(body.auth_time, now), answered: now, askAt: now + FRESH })
    return user
  } catch (error) {
    // Nobody can be let in or put out while Access is away. Someone it had just let in may finish what they are doing.
    if (!before?.user || Date.now() - before.answered > OUTAGE) {
      known().delete(id)
      throw error
    }
    known().set(id, { ...before, asking: undefined, askAt: Date.now() + RETRY })
    adminLog(`Access could not be reached (${error instanceof Error ? error.message : String(error)}). Its last answer stands for up to 10 minutes.`)
    return before.user
  }
}

/** Who a request's cookie belongs to, as Access has it, or null. */
export async function accessUser(value: string | undefined, env: Env): Promise<AdminUser | null> {
  const { access } = accessSettings(env)
  const held = access && heldIn(access, value)
  return held ? userOf(access, held.token) : null
}

async function userOf(access: AccessSettings, token: string): Promise<AdminUser | null> {
  const id = idOf(token)
  if (sessionEnded(id)) return null
  const before = known().get(id)
  if (before?.asking) return before.asking
  if (before && Date.now() < before.askAt) return before.user
  const asking = check(access, token, before)
  // A page asks several times at once: they share one question.
  known().set(id, { ...(before ?? { user: null, proved: 0, answered: 0, askAt: 0 }), asking })
  return asking
}

/** How long a sign-in in Access counts as proof that it is them, for a change a stolen session must not make. */
const CONFIRMED = 15 * 60_000

/**
 * Whether whoever holds this cookie proved to Access who they are in the last
 * 15 minutes. For an app that asked for the password again before a sensitive
 * change: on Access, sending them to accessConfirmUrl takes its place. That
 * gives this browser a new session. The time is the one in the cookie, from
 * when the session was made, so signing in again never vouches for a copy.
 */
export async function accessConfirmed(value: string | undefined, env: Env): Promise<boolean> {
  const { access } = accessSettings(env)
  const held = access && heldIn(access, value)
  if (!held) return false
  return Date.now() - held.proved * 1000 < CONFIRMED && (await accessUser(value, env)) !== null
}

/** Where on this site someone proves to Access again who they are, or null while the app is not on Access. */
export const accessConfirmUrl = (env: Env): string | null => (usesAccess(env) && accessSettings(env).access ? '/admin/api/login?confirm=1' : null)

/** Access's launchpad, where someone signs out of Access itself, or null while the app is not on Access. */
export const accessHome = (env: Env): string | null => {
  const { access } = usesAccess(env) ? accessSettings(env) : { access: null }
  return access && `${access.url}/`
}

const goTo = (address: string, ...cookies: string[]) => {
  const headers = new Headers({ ...adminResponseHeaders, Location: address })
  for (const each of cookies) headers.append('Set-Cookie', each)
  return new Response(null, { status: 303, headers })
}

/** Where Access sends people back to: this route, at the app's own address, or on this computer while it runs there. */
function redirectUri(request: Request, site: string): string {
  const host = request.headers.get('host') ?? ''
  return `${/^localhost(:\d{1,5})?$/.test(host) ? `http://${host}` : new URL(site).origin}/admin/api/login`
}

/**
 * GET /admin/api/login: sends the browser to Access, and takes it back from
 * there with a code. With ?confirm=1 they sign in there again even if they are
 * signed in, for a session that says they just did.
 */
export async function accessSignIn(request: Request, site: string, env: Env): Promise<Response> {
  const { access } = accessSettings(env)
  if (!access) return new Response(null, { status: 404, headers: adminResponseHeaders })
  const params = new URL(request.url).searchParams
  const state = params.get('state')
  if (!state) {
    const flow = { state: randomBytes(24).toString('base64url'), verifier: randomBytes(32).toString('base64url') }
    const authorize = `/oauth/authorize?${new URLSearchParams({
      response_type: 'code',
      client_id: access.id,
      redirect_uri: redirectUri(request, site),
      state: flow.state,
      code_challenge: createHash('sha256').update(flow.verifier).digest('base64url'),
      code_challenge_method: 'S256',
    })}`
    const to = params.get('confirm') === '1' ? `/sign-in?${new URLSearchParams({ again: '1', next: authorize })}` : authorize
    return goTo(`${access.url}${to}`, cookie(ACCESS_FLOW_COOKIE, `${flow.state}.${flow.verifier}`, 600))
  }

  const done = cookie(ACCESS_FLOW_COOKIE, '', 0)
  const from = whoFrom(request.headers)
  const failed = (why: string) => {
    adminLog(`sign-in through Access failed from ${from}: ${why}`)
    return goTo('/admin/login?problem=failed', done)
  }
  // Only the browser that started this sign-in may finish it.
  const [expected, verifier] = (readCookie(request.headers.get('cookie'), ACCESS_FLOW_COOKIE) ?? '').split('.')
  if (!expected || !verifier || !same(expected, state)) return failed('this browser did not start it, or it took too long')
  if (params.get('error') === 'access_denied') {
    adminLog(`sign-in through Access refused from ${from}: the account has no access to this app`)
    return goTo('/admin/login?problem=denied', done)
  }
  // Anyone can make up a state and a cookie that match, so these are counted before Access is asked.
  const key = limitKey(clientIp(request.headers))
  const { access: limit } = adminLimits()
  if (limit.hit(key) > 0) return failed('too many attempts')
  try {
    const { body } = await ask(access, 'token', { grant_type: 'authorization_code', code: params.get('code') ?? '', redirect_uri: redirectUri(request, site), code_verifier: verifier })
    const token = body.access_token
    if (typeof token !== 'string' || !tokenShape.test(token)) return failed(typeof body.error === 'string' ? body.error.slice(0, 40) : 'no token came back')
    if (sessionEnded(idOf(token))) {
      // Access was not reached at that sign-out. Once it knows, the next sign-in gets a new token.
      await revoke(access, token)
      return failed('Access gave back a session that had ended here')
    }
    // Asked anew, for when they last proved who they are, should Access give the same token again.
    known().delete(idOf(token))
    const user = await userOf(access, token)
    if (!user) return failed('the new session was not good')
    // Read before anything else is waited for: an older check of the same token may still answer.
    const proved = known().get(idOf(token))?.proved ?? 0
    // A sign-in that worked never uses up the limit.
    limit.forget(key)
    // The one it takes the place of is done with, wherever a copy of it may be.
    const before = heldIn(access, readCookie(request.headers.get('cookie'), ACCESS_COOKIE))
    if (before && before.token !== token) await end(access, before)
    adminLog(`login by ${user.name.replace(/[^\x20-\x7e]/g, ' ').slice(0, 100)} from ${from}`)
    return goTo('/admin', done, cookie(ACCESS_COOKIE, cookieFor(access, token, proved), LONGEST))
  } catch (error) {
    return failed(error instanceof Error ? error.message : String(error))
  }
}

const revoke = (access: AccessSettings, token: string) =>
  ask(access, 'revoke', { token }).catch((error: unknown) => adminLog(`Access could not be told that a session ended: ${error instanceof Error ? error.message : String(error)}`))

/** Ends a session, here for good and in Access. It has ended here whatever Access says. */
async function end(access: AccessSettings, { token }: Held): Promise<void> {
  // A copy of an ended one must not make the site call Access again and again.
  if (sessionEnded(idOf(token))) return
  // From now, not from when this one was made: another cookie may hold the same token.
  endSessionId(idOf(token), Math.floor(Date.now() / 1000) + LONGEST)
  known().delete(idOf(token))
  await revoke(access, token)
}

/** Ends the session a request holds, and answers the cookie that clears it. */
export async function accessSignOut(request: Request, env: Env): Promise<string> {
  const { access } = accessSettings(env)
  const held = access && heldIn(access, readCookie(request.headers.get('cookie'), ACCESS_COOKIE))
  if (held) {
    adminLog(`logout from ${whoFrom(request.headers)}`)
    await end(access, held)
  }
  return cookie(ACCESS_COOKIE, '', 0)
}
