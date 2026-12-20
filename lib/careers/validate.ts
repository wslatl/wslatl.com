import type { Personal } from './types'

/** The most each field may hold, in characters. The form shows the same. */
export const limits = { name: 100, email: 254, discord: 40, experience: 2000, why: 2000 } as const

export type FieldName = 'roleId' | 'name' | 'email' | 'timezone' | 'discord' | 'experience' | 'why'
export type FieldError = 'required' | 'tooLong' | 'email' | 'choice'

/** Every IANA zone the server knows, plus UTC. */
export const timezones: readonly string[] = [...new Set(['UTC', ...Intl.supportedValuesOf('timeZone')])]
const zoneSet = new Set(timezones)

/**
 * The text without control characters (but tab and newline) and without the
 * bidi overrides that can make a name read differently from what it is.
 */
export function stripUnwanted(text: string): string {
  let out = ''
  for (const char of text) {
    const code = char.codePointAt(0) ?? 0
    const control = (code < 0x20 && code !== 0x09 && code !== 0x0a) || (code >= 0x7f && code <= 0x9f)
    const bidi = (code >= 0x202a && code <= 0x202e) || (code >= 0x2066 && code <= 0x2069)
    if (!control && !bidi) out += char
  }
  return out
}

/** Trimmed, newlines made \n, odd characters out. */
function clean(value: unknown, multiline: boolean): string {
  if (typeof value !== 'string') return ''
  const text = stripUnwanted(value.replace(/\r\n?/g, '\n'))
  return (multiline ? text : text.replace(/\s+/g, ' ')).trim()
}

// No characters an address list or a display name uses (, ; < > " ( ) [ ] \), so one
// typed address can only ever be one recipient.
const emailShape = /^[^\s@,;<>"()[\]\\]+@[^\s@.,;<>"()[\]\\]+(?:\.[^\s@.,;<>"()[\]\\]+)+$/

export type Checked = { ok: true; roleId: string; personal: Personal } | { ok: false; errors: Partial<Record<FieldName, FieldError>> }

/**
 * Checks what the form sent. Nothing here trusts the browser: lengths are
 * counted on the cleaned text, the role must be one of `openRoleIds`, and
 * the zone one the server knows.
 */
export function checkApplication(input: Record<string, unknown>, openRoleIds: readonly string[]): Checked {
  const errors: Partial<Record<FieldName, FieldError>> = {}
  const text = (name: Exclude<FieldName, 'roleId' | 'timezone'>, multiline = false, required = true) => {
    const value = clean(input[name], multiline)
    if (!value) {
      if (required) errors[name] = 'required'
    } else if (value.length > limits[name]) errors[name] = 'tooLong'
    return value
  }

  const roleId = clean(input.roleId, false)
  if (!roleId) errors.roleId = 'required'
  else if (!openRoleIds.includes(roleId)) errors.roleId = 'choice'

  const name = text('name')
  const email = text('email')
  if (email && !errors.email && !emailShape.test(email)) errors.email = 'email'
  const timezone = clean(input.timezone, false)
  if (!timezone) errors.timezone = 'required'
  else if (!zoneSet.has(timezone)) errors.timezone = 'choice'
  const discord = text('discord', false, false)
  const experience = text('experience', true)
  const why = text('why', true)

  if (Object.keys(errors).length > 0) return { ok: false, errors }
  return { ok: true, roleId, personal: { name, email, timezone, discord, experience, why } }
}
