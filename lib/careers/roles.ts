import type { Locale } from '@/i18n/config'
import { isBillingRole, type Role, type RoleText } from './types'
import { stripUnwanted } from './validate'

export const roleLimits = { title: 80, summary: 400 } as const

export const roleLanguages: readonly { code: Locale; label: string }[] = [
  { code: 'en', label: 'English' },
  { code: 'es', label: 'Spanish' },
  { code: 'fr', label: 'French' },
  { code: 'de', label: 'German' },
  { code: 'pt', label: 'Portuguese' },
]

// The house style: no en dash, em dash or middle dot anywhere on the site.
// Built from their code points, so this file holds none of them itself.
const dashes = new RegExp(`[${String.fromCodePoint(0x2013, 0x2014, 0xb7)}]`)

export type RoleCheck = { ok: true; role: Omit<Role, 'id'> } | { ok: false; errors: Record<string, string> }

/** Checks what the role form sent: `{ open, 'title.en', 'summary.en', ... }`. */
export function checkRole(values: Record<string, unknown>): RoleCheck {
  const errors: Record<string, string> = {}
  const title = { en: '' } as RoleText
  const summary = { en: '' } as RoleText
  for (const { code } of roleLanguages) {
    for (const [field, into, max] of [
      ['title', title, roleLimits.title],
      ['summary', summary, roleLimits.summary],
    ] as const) {
      const name = `${field}.${code}`
      const raw = values[name]
      const text = typeof raw === 'string' ? stripUnwanted(raw.replace(/\s+/g, ' ')).trim() : ''
      if (!text) {
        if (code === 'en') errors[name] = 'English is required.'
        continue
      }
      if (text.length > max) errors[name] = `At most ${max} characters.`
      else if (dashes.test(text)) errors[name] = 'No em dash, en dash or middle dot: use a comma, a colon or a plain hyphen.'
      else into[code] = text
    }
  }
  if (!isBillingRole(values.billingRole)) errors.billingRole = 'Choose one from the list.'
  if (Object.keys(errors).length > 0 || !isBillingRole(values.billingRole)) return { ok: false, errors }
  return { ok: true, role: { open: values.open === true, billingRole: values.billingRole, title, summary } }
}
