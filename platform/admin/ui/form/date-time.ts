import { adminTimeZone } from '../../text'

/**
 * The arithmetic behind DateTimeField: a wall-clock time in the admin's
 * time zone (US Central, with its daylight saving) to the moment it names,
 * and back. Plain functions, so a test can hold them to the clock's turns.
 */

const wallFormat = new Intl.DateTimeFormat('en-CA', {
  timeZone: adminTimeZone,
  hourCycle: 'h23',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  second: '2-digit',
})

/** The zone's wall clock at a moment, read back as if it were UTC. */
function wallAsUtc(ms: number): number {
  const part = Object.fromEntries(wallFormat.formatToParts(ms).map(({ type, value }) => [type, Number(value)]))
  return Date.UTC(part.year, part.month - 1, part.day, part.hour, part.minute, part.second)
}

/** "2026-12-08T14:30": the zone's wall clock at a moment, as a datetime-local input writes it. */
export function wallOf(instant: Date): string {
  return new Date(wallAsUtc(instant.getTime())).toISOString().slice(0, 16)
}

const wallPattern = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/

/**
 * The moment a wall-clock time in the zone names, or null for text that is
 * no time. A time the clock skips in spring is read as the hour after it;
 * a time it repeats in autumn is read as its first turn.
 */
export function instantOf(wall: string): Date | null {
  const match = wallPattern.exec(wall)
  if (!match) return null
  const [year, month, day, hour, minute] = match.slice(1).map(Number)
  const asUtc = Date.UTC(year, month - 1, day, hour, minute)
  if (new Date(asUtc).toISOString().slice(0, 16) !== wall) return null
  // The offset at the guess, then at the guess moved by it: right on every day but the turns themselves.
  const first = asUtc - (wallAsUtc(asUtc) - asUtc)
  const second = asUtc - (wallAsUtc(first) - first)
  // A time the clock skips never reads back as itself: it takes the offset after the turn, which puts it in the hour after the gap.
  return new Date(wallAsUtc(second) === asUtc ? second : first)
}

/** The value a DateTimeField sends for a wall-clock time: an ISO moment in UTC, "2026-12-08T20:30:00.000Z", or "" while it is empty or no time. */
export function isoOf(wall: string): string {
  return instantOf(wall)?.toISOString() ?? ''
}

/** The wall-clock time an ISO moment shows as, or "" for text that is none. */
export function wallFromIso(iso: string | null | undefined): string {
  if (!iso) return ''
  const instant = new Date(iso)
  return Number.isNaN(instant.getTime()) ? '' : wallOf(instant)
}

/** True for "2026-12-08", a day that exists. */
export function isDay(text: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(text) && new Date(`${text}T00:00:00Z`).toISOString().slice(0, 10) === text
}
