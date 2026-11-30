import type { Locale } from '../../i18n/config'
import { adminTimeZone } from '../text'

/**
 * Times, numbers and sizes as the admin writes them, in one language, on
 * the server and in the browser alike: every one through Intl, never by
 * joining words, so German writes 1.234,5 and French 1 234,5. Every time
 * is US Central, labelled CT in every language (the admin UI spec, 2.10).
 * Nothing here reads the request, so a client island can use it too.
 */

/** What every admin time is labelled with, in every language. Screen readers hear the zone's name in words instead. */
export const zoneLabel = 'CT'

const dateTime = (locale: Locale, options: Intl.DateTimeFormatOptions) => new Intl.DateTimeFormat(locale, { timeZone: adminTimeZone, ...options })

/** The year a moment falls in, in US Central time. */
const yearOf = (date: Date) => dateTime('en', { year: 'numeric' }).format(date)

/** A record's time: "Nov 20, 2026, 4:00 AM CT". */
export function longTime(date: Date, locale: Locale): string {
  return `${dateTime(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(date)} ${zoneLabel}`
}

/** The exact time, with seconds, as a tooltip shows it: "Nov 20, 2026, 4:00:12 AM CT". */
export function exactTime(date: Date, locale: Locale): string {
  return `${dateTime(locale, { dateStyle: 'medium', timeStyle: 'medium' }).format(date)} ${zoneLabel}`
}

/** A time in a list: "Nov 20, 4:00 AM", with the year only when it is not this year. */
export function shortTime(date: Date, now: number, locale: Locale): string {
  const thisYear = yearOf(date) === yearOf(new Date(now))
  return dateTime(locale, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', ...(thisYear ? {} : { year: 'numeric' }) }).format(date)
}

/** A day, as a source line names when a value was saved: "Nov 18", with the year only when it is not this year. */
export function shortDate(date: Date, now: number, locale: Locale): string {
  const thisYear = yearOf(date) === yearOf(new Date(now))
  return dateTime(locale, { month: 'short', day: 'numeric', ...(thisYear ? {} : { year: 'numeric' }) }).format(date)
}

/** A log line's time, to the second, in CT: "3:58:01 PM", "15:58:01" where the language has the 24-hour clock. The log says once that its times are CT. */
export function logTime(date: Date, locale: Locale): string {
  return dateTime(locale, { hour: 'numeric', minute: '2-digit', second: '2-digit' }).format(date)
}

/** A time of day, labelled CT: "4:12 PM CT", or "16:12 CT" where the language has the 24-hour clock. */
export function clockTime(date: Date, locale: Locale): string {
  return `${dateTime(locale, { hour: 'numeric', minute: '2-digit' }).format(date)} ${zoneLabel}`
}

const minute = 60
const hour = 60 * minute
const day = 24 * hour

/**
 * How long ago or how soon, from now: "3 hours ago", "yesterday", "in 5
 * minutes", "now". Each unit is used until the next one rounds to 1, the
 * way people say it.
 */
export function relativeTime(date: Date, now: number, locale: Locale): string {
  const seconds = Math.round((date.getTime() - now) / 1000)
  const size = Math.abs(seconds)
  const format = new Intl.RelativeTimeFormat(locale, { numeric: 'auto' })
  if (size < 45) return format.format(0, 'second')
  if (size < 45 * minute) return format.format(Math.round(seconds / minute), 'minute')
  if (size < 22 * hour) return format.format(Math.round(seconds / hour), 'hour')
  if (size < 26 * day) return format.format(Math.round(seconds / day), 'day')
  if (size < 320 * day) return format.format(Math.round(seconds / (30.44 * day)), 'month')
  return format.format(Math.round(seconds / (365.25 * day)), 'year')
}

/** A whole or decimal number: 12,345.5 in English, 12.345,5 in German. */
export function formatNumber(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale, { maximumFractionDigits: 2 }).format(value)
}

/** A share given in percent, 0 to 100: 99.97 is "99.97%" in English, "99,97 %" in German. */
export function formatPercent(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale, { style: 'percent', maximumFractionDigits: 2 }).format(value / 100)
}

/** A change, with its sign: "+12", "-3", "0". */
export function formatSigned(value: number, locale: Locale): string {
  return new Intl.NumberFormat(locale, { signDisplay: 'exceptZero', maximumFractionDigits: 2 }).format(value)
}

const durationUnits = [
  ['day', day],
  ['hour', hour],
  ['minute', minute],
  ['second', 1],
] as const

/**
 * A length of time in seconds, in its two largest units: "1 hr 20 min" in
 * English, "1 Std., 20 Min." in German. Intl's unit names, joined by Intl,
 * so no word here needs translating.
 */
export function formatDuration(totalSeconds: number, locale: Locale): string {
  let left = Math.max(0, Math.round(totalSeconds))
  const parts: string[] = []
  for (const [unit, size] of durationUnits) {
    const count = Math.floor(left / size)
    left -= count * size
    // "1 hr", not "1 hr 0 min": the second unit only when it is more than nothing.
    if (parts.length > 0 && count === 0) break
    if (count > 0) parts.push(new Intl.NumberFormat(locale, { style: 'unit', unit, unitDisplay: 'short' }).format(count))
    if (parts.length === 2) break
  }
  if (parts.length === 0) return new Intl.NumberFormat(locale, { style: 'unit', unit: 'second', unitDisplay: 'short' }).format(0)
  return new Intl.ListFormat(locale, { type: 'unit', style: 'narrow' }).format(parts)
}

const byteUnits = ['byte', 'kilobyte', 'megabyte', 'gigabyte', 'terabyte'] as const

/** A size in bytes, in thousands as its unit says: "1.5 MB", "1,5 MB". */
export function formatBytes(bytes: number, locale: Locale): string {
  let value = Math.max(0, bytes)
  let unit = 0
  while (value >= 1000 && unit < byteUnits.length - 1) {
    value /= 1000
    unit++
  }
  return new Intl.NumberFormat(locale, { style: 'unit', unit: byteUnits[unit], unitDisplay: 'short', maximumFractionDigits: unit === 0 ? 0 : 1 }).format(value)
}

/** A language's own name, as a sentence in that language uses it: "Deutsch", "français". */
export function languageName(locale: Locale): string {
  return new Intl.DisplayNames(locale, { type: 'language' }).of(locale) ?? locale
}
