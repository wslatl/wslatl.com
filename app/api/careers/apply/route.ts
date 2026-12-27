import { createHash } from 'node:crypto'
import { NextResponse } from 'next/server'
import { siteConfig } from '@/config/site'
import { defaultLocale, isLocale, localePath, type Locale } from '@/i18n/config'
import { sameOrigin } from '@/platform/admin/origin'
import { clientIp, limitKey } from '@/platform/admin/server/request'
import { rateLimiter } from '@/platform/admin/server/rate-limit'
import { careersKey, checkFormToken } from '@/lib/careers/key'
import { sendApplicationEmails } from '@/lib/careers/notify'
import { isSolved } from '@/lib/careers/proof'
import { addApplication, CareersError, openRoles } from '@/lib/careers/store'
import { roleText } from '@/lib/careers/types'
import { checkApplication, limits } from '@/lib/careers/validate'

/**
 * The careers form's one way in, and the site's only public POST. In order:
 * the same site and the form's type, the per-address limit, the body read
 * up to its size, the trap field and the time check, the browser check,
 * every field checked again here, that the page has not sent one already,
 * then the limit for everyone, and only then the store. The page's script
 * sends the form with `Accept: application/json` and gets JSON back; a
 * browser without script cannot do the browser check, and is sent back to
 * the page, which says so.
 *
 * A trap or a too-fast form gets the same "sent" answer as a real one, and
 * nothing is stored: a script learns nothing from it.
 */

const HOUR = 60 * 60 * 1000
// 5 an hour from one address (an IPv6 /64), counted before anything else is
// read; a form the server refuses as invalid gives its attempt back.
const perAddress = rateLimiter({ limit: 5, windowMs: HOUR })
// 30 stored applications an hour from everyone, so a flood of real-looking
// ones cannot fill the disk however many addresses it uses. Counted only for
// an application that passed every check, so junk cannot close the form.
const overall = rateLimiter({ limit: 30, windowMs: HOUR })
// One confirmation a day to any one address, so a script cannot use the
// form to send a stranger mail; the application is stored either way.
const confirmations = rateLimiter({ limit: 1, windowMs: 24 * HOUR })
// One application from each page drawn, so one visit to the page is not worth
// a day of sending. A restart forgets them, and the limits above still hold.
const pages = rateLimiter({ limit: 1, windowMs: 24 * HOUR })
const addressKey = (email: string) => createHash('sha256').update(email.toLowerCase()).digest('base64url')

// The fields at their longest, as a form encodes them (a character of three
// UTF-8 bytes is nine once percent-encoded), with room for the rest.
const MAX_BYTES = 12 * (limits.name + limits.email + limits.discord + limits.experience + limits.why) + 4096

type Outcome = 'sent' | 'invalid' | 'busy' | 'closed' | 'refused' | 'expired'

const statusOf: Record<Outcome, number> = { sent: 200, invalid: 422, busy: 429, closed: 503, refused: 403, expired: 409 }

function answer(request: Request, locale: Locale, outcome: Outcome, extra: Record<string, unknown> = {}, retryAfter?: number) {
  const headers: Record<string, string> = { 'Cache-Control': 'no-store', 'X-Robots-Tag': 'noindex' }
  if (retryAfter) headers['Retry-After'] = String(retryAfter)
  if ((request.headers.get('accept') ?? '').includes('application/json')) {
    return NextResponse.json({ ok: outcome === 'sent', outcome, ...extra }, { status: statusOf[outcome], headers })
  }
  // Without script: back to the page, with only the outcome in the address,
  // never anything the applicant typed.
  const to = new URL(`${localePath(locale, '/careers')}?${outcome === 'sent' ? 'sent=1' : `error=${outcome}`}#apply`, siteConfig.siteUrl)
  return NextResponse.redirect(to, { status: 303, headers })
}

/** The body as text, or null once it passes `max` bytes, however it is sent (a missing Content-Length, chunks). */
async function readCapped(request: Request, max: number): Promise<string | null> {
  if (Number(request.headers.get('content-length') ?? 0) > max) return null
  if (!request.body) return ''
  const reader = request.body.getReader()
  const chunks: Uint8Array[] = []
  let size = 0
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    size += value.byteLength
    if (size > max) {
      await reader.cancel()
      return null
    }
    chunks.push(value)
  }
  return Buffer.concat(chunks).toString('utf8')
}

export async function POST(request: Request) {
  const fallback = defaultLocale
  if (!sameOrigin(request.headers, siteConfig.siteUrl)) return answer(request, fallback, 'refused')
  if (!(request.headers.get('content-type') ?? '').startsWith('application/x-www-form-urlencoded')) {
    return answer(request, fallback, 'refused')
  }

  const who = limitKey(clientIp(request.headers))
  const wait = perAddress.hit(who)
  if (wait > 0) return answer(request, fallback, 'busy', {}, wait)

  const raw = await readCapped(request, MAX_BYTES)
  if (raw === null) return answer(request, fallback, 'invalid')
  const form = Object.fromEntries(new URLSearchParams(raw))
  const locale = typeof form.locale === 'string' && isLocale(form.locale) ? form.locale : fallback

  const key = careersKey()
  if (!key) return answer(request, locale, 'closed')

  // The trap: a field people never see. Then the time the page was drawn,
  // signed by the server: a form sent within 3 seconds is a script's. A page
  // left open for over a day is a person's, and is asked to reload.
  const token = checkFormToken(key, form.token)
  if ((form.leave_blank ?? '') !== '' || token === 'bad') return answer(request, locale, 'sent')
  if (token === 'old') return answer(request, locale, 'expired')
  if (!(await isSolved(form.token, form.proof))) return answer(request, locale, 'refused')

  try {
    const roles = await openRoles()
    const checked = checkApplication(form, roles.map((role) => role.id))
    if (!checked.ok) {
      perAddress.forget(who)
      return answer(request, locale, 'invalid', { errors: checked.errors })
    }
    if (pages.hit(form.token) > 0) return answer(request, locale, 'expired')
    const everyone = overall.hit('everyone')
    if (everyone > 0) {
      pages.forget(form.token)
      return answer(request, locale, 'busy', {}, everyone)
    }
    const application = await addApplication(checked.roleId, checked.personal).catch((error: unknown) => {
      pages.forget(form.token)
      throw error
    })
    const role = roles.find((entry) => entry.id === checked.roleId)
    // After the answer is decided, never holding it up; a failure is only logged.
    const confirm = confirmations.hit(addressKey(checked.personal.email)) === 0
    void sendApplicationEmails(application, role ? roleText(role.title, locale) : application.roleTitle, locale, confirm)
    return answer(request, locale, 'sent')
  } catch (error) {
    if (error instanceof CareersError) {
      console.error(`[careers] An application was not stored: ${error.message}`)
      return answer(request, locale, 'closed')
    }
    throw error
  }
}
