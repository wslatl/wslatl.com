'use client'

import { useSyncExternalStore } from 'react'

const never = () => () => {}

/** The line with the year after its © moved on to `year`, and never back: a visitor's clock can be wrong. */
export function lineInYear(text: string, year: number): string {
  return text.replace(/(?<=©\s*)\d{4}/, (written) => String(Math.max(Number(written), year)))
}

/**
 * A footer's rights notice. A static page keeps the year it was built in, and
 * cannot be made again while the site runs (csp/README.md), so the browser
 * moves the year on when a new one has started.
 */
export function CopyrightLine({ text }: { text: string }) {
  const year = useSyncExternalStore(never, () => new Date().getFullYear(), () => 0)
  return lineInYear(text, year)
}
