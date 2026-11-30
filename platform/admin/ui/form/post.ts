import type { AdminRoute, Json } from './types'

/** Any origin will do: the address is only resolved to see where its path ends up, never fetched from here. */
const probe = 'https://admin.invalid'

/**
 * True for an address under /admin/api/, the only place the admin's islands
 * post to or read from. It is resolved as the browser will resolve it, so a
 * dot segment written any way ("..", "%2e%2e", ".%2E") cannot walk out of
 * /admin/api/ to another path on the site.
 */
export function isAdminRoute(route: unknown): route is AdminRoute {
  if (typeof route !== 'string' || !route.startsWith('/admin/api/') || route.includes('\\')) return false
  try {
    const url = new URL(route, probe)
    return url.origin === probe && url.pathname.startsWith('/admin/api/')
  } catch {
    return false
  }
}

/** What came back: the status and the JSON body (an empty object when there was none), or status 0 when nothing came back at all. */
export type Answered = { status: number; data: Record<string, unknown> }

/**
 * One JSON request to an admin route, as every admin request must be: from
 * this page, as JSON, an object. Any other address is refused before
 * anything is sent, so a prop can never point an island somewhere else.
 * A request that gets no answer (offline, the server restarting) is status 0.
 */
export async function postJson(route: string, body: Record<string, Json | undefined>, init: { signal?: AbortSignal } = {}): Promise<Answered> {
  if (!isAdminRoute(route)) throw new Error(`Admin forms post only to addresses under /admin/api/, and ${JSON.stringify(String(route).slice(0, 80))} is not one.`)
  return answered(() =>
    fetch(route, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      credentials: 'same-origin',
      cache: 'no-store',
      body: JSON.stringify(body),
      signal: init.signal,
    }),
  )
}

/** One read from an admin route, as a Combobox's search makes it. */
export async function getJson(route: string, init: { signal?: AbortSignal } = {}): Promise<Answered> {
  if (!isAdminRoute(route)) throw new Error(`Admin islands read only addresses under /admin/api/, and ${JSON.stringify(String(route).slice(0, 80))} is not one.`)
  return answered(() => fetch(route, { headers: { Accept: 'application/json' }, credentials: 'same-origin', cache: 'no-store', signal: init.signal }))
}

async function answered(send: () => Promise<Response>): Promise<Answered> {
  let response: Response
  try {
    response = await send()
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') throw error
    return { status: 0, data: {} }
  }
  const data: unknown = await response.json().catch(() => ({}))
  return { status: response.status, data: data !== null && typeof data === 'object' && !Array.isArray(data) ? (data as Record<string, unknown>) : { items: data } }
}

/** The route's own words for a failure, when it sent any: the error, as plain text. */
export function errorText(data: Record<string, unknown>): string | null {
  return typeof data.error === 'string' && data.error.trim() !== '' ? data.error.trim().slice(0, 500) : null
}
