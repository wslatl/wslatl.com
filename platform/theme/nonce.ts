import { headers } from 'next/headers'

/**
 * The nonce of this request's Content-Security-Policy, or undefined when
 * the page has none. The admin's proxy (admin/proxy.ts) puts a fresh nonce
 * in the policy of every admin page, and Next reads it from the same request
 * header to mark its own scripts; this reads it for the one script the kit
 * writes itself. It makes the page dynamic, which the admin's already is:
 * do not call it from a public layout.
 */
export async function pageNonce(): Promise<string | undefined> {
  const policy = (await headers()).get('content-security-policy') ?? ''
  return /'nonce-([A-Za-z0-9+/=_-]+)'/.exec(policy)?.[1]
}
