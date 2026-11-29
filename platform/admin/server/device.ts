import 'server-only'
import { createHmac, randomBytes, timingSafeEqual } from 'node:crypto'
import { readCookies } from '../../lib/cookies'
import type { SessionKeys } from './session'

/**
 * The device cookie, after OWASP's device cookies against password guessing.
 * A browser that has signed in here before carries a cookie the site signed,
 * and its sign-in attempts are counted on their own, by that browser, rather
 * than against the limit everyone shares (rate-limit.ts). So a flood of
 * guesses from many addresses, which fills the shared limit, does not hold
 * up a browser that still has its cookie, and the flood gains nothing by it:
 * without a cookie the site signed, an attempt counts like any other. A
 * stolen cookie still gets only its own few attempts. Another host under the
 * same domain can still make the browser drop the cookie, or send /admin
 * cookies too large to read, and nothing kept in a cookie can stop that
 * (README.md, "What the device cookie cannot hold against").
 *
 *   <id, 22 characters of base64url>.<base64url HMAC-SHA256 of "device.<id>">
 *
 * The id is 16 bytes: when the cookie was made, in seconds, as a 4-byte
 * number, then 12 random bytes. So the site can tell an old cookie from a
 * fresh one without storing anything, and one older than 180 days counts as
 * none, wherever it was kept. The name, the shape, the key and what is signed
 * are the same as the main website's own device cookie, so a browser it knows
 * stays known once that site moves onto the kit, as long as it makes the id
 * the same way.
 *
 * The key is derived from ADMIN_SESSION_SECRET, apart from the session's own
 * key, and from the password hash too: changing either ends every browser's
 * standing, so cookies gathered by someone who once had the old password
 * stop counting the moment it changes. A fresh cookie is set at every
 * sign-in, and it is kept on sign-out. It opens nothing by itself.
 */
export const DEVICE_COOKIE = 'admin_device'
export const DEVICE_SECONDS = 180 * 24 * 60 * 60

// The id, then the signature, as Node writes base64url. Anything else, a
// stray character or another spelling of the same bytes, is not ours.
const shape = /^[A-Za-z0-9_-]{22}\.[A-Za-z0-9_-]{43}$/

/** The key device cookies are signed with, apart from the session's own. */
function deviceKey({ secret, passwordHash }: SessionKeys): Buffer {
  return createHmac('sha256', secret).update(`admin device\n${passwordHash}`).digest()
}

function sign(id: string, key: Buffer): Buffer {
  return createHmac('sha256', key).update(`device.${id}`).digest()
}

export function createDevice(keys: SessionKeys, now = Date.now()): string {
  const id = Buffer.alloc(16)
  id.writeUInt32BE(Math.floor(now / 1000), 0)
  randomBytes(12).copy(id, 4)
  const text = id.toString('base64url')
  return `${text}.${sign(text, deviceKey(keys)).toString('base64url')}`
}

/** readDevice, asking for the key only once a value is shaped like one of ours, so knownDevice can make it once for every cookie it reads. */
function readSigned(value: string | undefined, key: () => Buffer, now: number): string | null {
  if (typeof value !== 'string' || !shape.test(value)) return null
  const [id, signature] = value.split('.')
  const given = Buffer.from(signature, 'base64url')
  const bytes = Buffer.from(id, 'base64url')
  if (given.toString('base64url') !== signature || bytes.toString('base64url') !== id) return null
  const expected = sign(id, key())
  if (given.length !== expected.length || !timingSafeEqual(given, expected)) return null
  // A minute of leeway for clocks, and never longer than one lifetime.
  const made = bytes.readUInt32BE(0)
  const seconds = now / 1000
  return made <= seconds + 60 && seconds < made + DEVICE_SECONDS ? id : null
}

/**
 * The id of the browser a device cookie names, when the site signed it as it
 * is and it is less than 180 days old; null for anything else.
 */
export function readDevice(value: string | undefined, keys: SessionKeys, now = Date.now()): string | null {
  return readSigned(value, () => deviceKey(keys), now)
}

/**
 * How many device cookies a sign-in reads, at most. The name has no
 * __Host- prefix, so another host under the same registrable domain can set
 * cookies of this name for any domain that it and the app's own host are
 * both under, and the browser sends those to the app. For each such domain:
 * one on each of the six paths that cover the sign-in route (/, /admin,
 * /admin/, /admin/api, /admin/api/, /admin/api/login), once Partitioned and
 * once not, so twelve. The browser sends the longer paths first, and of two
 * on the same path the older, so up to ten of the twelve go ahead of the
 * owner's own, which is on /admin. A host beside the app shares one such
 * domain with it, the registrable one; a host below the app's own shares
 * every domain from the app's host up, two for status.wslatl.com. 64 is
 * past what five such domains could put in front.
 */
const MOST_DEVICE_COOKIES = 64

/**
 * The browser a request's Cookie header names: the first device cookie in
 * it the site signed, or null. Every one sent is tried, up to
 * MOST_DEVICE_COOKIES, not only the first, because the name has no __Host-
 * prefix (the cookie lives on /admin alone): another host under the same
 * domain can set cookies of this name that the browser sends here too, on
 * longer paths, which it sends first. Read first-only, such a cookie hid the
 * owner's own, and a flood of guesses then kept the owner out with everyone
 * else. A cookie the site did not sign still counts as none, and the key is
 * made once for them all, so a header stuffed with forgeries costs at most
 * 64 signature checks. No reading helps once another host has made the
 * browser drop the owner's cookie altogether (above).
 */
export function knownDevice(cookieHeader: string | null, keys: SessionKeys, now = Date.now()): string | null {
  let key: Buffer | undefined
  const theKey = () => (key ??= deviceKey(keys))
  for (const value of readCookies(cookieHeader, DEVICE_COOKIE, MOST_DEVICE_COOKIES)) {
    const id = readSigned(value, theKey, now)
    if (id) return id
  }
  return null
}

/** HttpOnly, Secure and SameSite=Strict, like the session, but only on /admin, for 180 days, as the main website's is. */
export function deviceCookie(value: string) {
  return {
    name: DEVICE_COOKIE,
    value,
    httpOnly: true,
    secure: true,
    sameSite: 'strict' as const,
    path: '/admin',
    maxAge: DEVICE_SECONDS,
  }
}
