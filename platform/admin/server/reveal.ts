import 'server-only'
import type { NextResponse } from 'next/server'
import type { SecretRevealData } from '../ui/form/types'
import { json } from './request'

/**
 * The server's half of a secret shown once (the admin UI spec, 4.21 and
 * 5.6): the answer to the POST that made it, and the only place its clear
 * value ever is. The route makes the value, keeps only its hash or its
 * encrypted form, and answers with this; the island that posted (a
 * SecretField's generate, an ActionButton, a Form) opens SecretReveal with
 * it, and Done drops it from the browser's memory.
 *
 * So the value is never in a page's server render (nor Next's router cache
 * or the RSC payload, so Back or a reload cannot bring it back), and the
 * answer carries Cache-Control: no-store, as every admin answer does. It
 * never goes in a toast, a flash, the address, the browser's storage or the
 * log: keep it out of adminLog, and run any remote reply that could hold it
 * through redactSecrets.
 *
 *   return revealAnswer({ title: t('rotated.title'), items: [{ label: t('user'), value: user }, { label: t('password'), value: password, secret: true }] })
 *
 * A shape that is not one throws, since it is the route's own mistake and
 * must never reach a browser half made.
 */
export function revealAnswer(reveal: SecretRevealData, extra: { result?: string } = {}): NextResponse {
  if (typeof reveal?.title !== 'string' || reveal.title.trim() === '') throw new TypeError('A secret shown once needs a title: what to copy, such as "Copy the new SMTP password".')
  if (!Array.isArray(reveal.items) || reveal.items.length === 0) throw new TypeError('A secret shown once needs at least one item to copy.')
  for (const item of reveal.items) {
    if (typeof item?.label !== 'string' || item.label.trim() === '' || typeof item.value !== 'string' || item.value === '') throw new TypeError('Each item of a secret shown once needs a label and a value, both text.')
  }
  if (reveal.note !== undefined && typeof reveal.note !== 'string') throw new TypeError("A secret shown once's note is text.")
  const items = reveal.items.map(({ label, value, mono, secret }) => ({ label, value, ...(mono === undefined ? {} : { mono }), ...(secret === undefined ? {} : { secret }) }))
  return json({ ok: true, reveal: { title: reveal.title, items, ...(reveal.note === undefined ? {} : { note: reveal.note }) }, ...(extra.result ? { result: extra.result } : {}) })
}
