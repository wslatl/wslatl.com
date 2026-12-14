import type { ReactNode } from 'react'

/**
 * A price's unit, such as "/mo", drawn as two pieces of text: "/" and "mo".
 * The page's inline data carries every text node as a string of its own,
 * and Google reads a lone "/mo" there as a link to a page called /mo, then
 * lists it as a 404. On screen and to a screen reader nothing changes.
 *
 * This only helps where the component renders on the server. A client
 * component's props travel in the inline data as they are.
 */
export function perUnit(unit: string): ReactNode {
  return unit.startsWith('/') ? (
    <>
      {'/'}
      {unit.slice(1)}
    </>
  ) : (
    unit
  )
}
