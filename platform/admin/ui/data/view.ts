/**
 * View preferences (the admin UI spec, 5.4): how the owner likes to look
 * at the work, never what to look at. A table's hidden columns, the
 * editor's split, whether it uses tabs, whether its details column is
 * folded. Kept per browser in one cookie, so the server draws them right
 * from the first paint: __Secure-admin_view, Path=/admin, SameSite=Strict,
 * a year, at most 1 KB of plain JSON keyed by the table's or editor's id.
 * It holds no secret and opens nothing; a value it cannot read is ignored
 * and the defaults apply.
 */

export type ViewPref = {
  /** A table's hidden columns, by key. */
  hidden?: string[]
  /** The editor's split, the text's share in percent: 30 to 70 in steps of 5. */
  split?: number
  /** The editor's text and preview as tabs, at any width. */
  tabs?: boolean
  /** The editor's details column folded to its strip. */
  folded?: boolean
}

export type ViewPrefs = Record<string, ViewPref>

export const viewCookie = '__Secure-admin_view'

/** The most the cookie holds, as plain JSON. */
export const viewLimit = 1024

const idPattern = /^[\w-]{1,40}$/
const keyPattern = /^[\w.-]{1,40}$/

/** One id's preferences, with anything it cannot use left out. */
function readPref(value: unknown): ViewPref | null {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) return null
  const given = value as Record<string, unknown>
  const pref: ViewPref = {}
  if (Array.isArray(given.hidden)) {
    const hidden = [...new Set(given.hidden.filter((key): key is string => typeof key === 'string' && keyPattern.test(key)))].slice(0, 30)
    pref.hidden = hidden
  }
  if (typeof given.split === 'number' && Number.isInteger(given.split) && given.split >= 30 && given.split <= 70 && given.split % 5 === 0) pref.split = given.split
  if (typeof given.tabs === 'boolean') pref.tabs = given.tabs
  if (typeof given.folded === 'boolean') pref.folded = given.folded
  return Object.keys(pref).length > 0 ? pref : null
}

/** The cookie's value, read: every id it can use, nothing else. Oversized or broken, it is none. */
export function parseView(raw: string | null | undefined): ViewPrefs {
  if (!raw) return {}
  let text: string
  try {
    text = decodeURIComponent(raw)
  } catch {
    return {}
  }
  if (new TextEncoder().encode(text).length > viewLimit) return {}
  let data: unknown
  try {
    data = JSON.parse(text)
  } catch {
    return {}
  }
  if (data === null || typeof data !== 'object' || Array.isArray(data)) return {}
  const prefs: ViewPrefs = {}
  for (const [id, value] of Object.entries(data as Record<string, unknown>)) {
    if (!idPattern.test(id) || id === '__proto__') continue
    const pref = readPref(value)
    if (pref) prefs[id] = pref
  }
  return prefs
}

/**
 * The preferences with one id's changed (null takes it off, as "Reset
 * columns" does), kept under the limit: the ids changed longest ago go
 * first, so the one just changed always stays.
 */
export function viewWith(prefs: ViewPrefs, id: string, pref: ViewPref | null): ViewPrefs {
  const next: ViewPrefs = {}
  for (const [key, value] of Object.entries(prefs)) if (key !== id) next[key] = value
  const own = pref ? readPref(pref) : null
  if (own && idPattern.test(id)) next[id] = own
  const size = (value: ViewPrefs) => new TextEncoder().encode(JSON.stringify(value)).length
  const ids = Object.keys(next).filter((key) => key !== id)
  while (size(next) > viewLimit && ids.length > 0) delete next[ids.shift() as string]
  return next
}

/**
 * Writes one id's preferences in this browser, at once, for the next
 * draw of the page. Only ever in the browser, from a client island; a
 * browser that refuses the cookie keeps the defaults.
 */
export function writeView(id: string, pref: ViewPref | null): void {
  if (typeof document === 'undefined') return
  try {
    const now = document.cookie
      .split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${viewCookie}=`))
    const prefs = viewWith(parseView(now?.slice(viewCookie.length + 1)), id, pref)
    const value = Object.keys(prefs).length > 0 ? encodeURIComponent(JSON.stringify(prefs)) : ''
    document.cookie = `${viewCookie}=${value}; Path=/admin; Max-Age=${value ? 31_536_000 : 0}; SameSite=Strict; Secure`
  } catch {
    // Storage blocked: the defaults stay.
  }
}
