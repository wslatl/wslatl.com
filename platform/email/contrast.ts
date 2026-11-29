/**
 * Contrast between two colours, as WCAG 2 measures it, for the checks on a
 * brand's colours and the tests that hold the tokens to it.
 */

/**
 * The contrast WCAG AA asks of text under 24px, or 18.66px bold. Every word
 * an email holds is that size, from the 11px reason line to the 16px button.
 */
export const TEXT_CONTRAST = 4.5

/** One channel of an sRGB colour, as light, from 0 to 1. */
function channel(value: number): number {
  const c = value / 255
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
}

/** A #rrggbb colour's relative luminance, from 0 (black) to 1 (white). */
function luminance(hex: string): number {
  const n = Number.parseInt(hex.slice(1), 16)
  return 0.2126 * channel((n >> 16) & 255) + 0.7152 * channel((n >> 8) & 255) + 0.0722 * channel(n & 255)
}

/** The contrast between two #rrggbb colours, from 1 (the same) to 21 (black on white), in either order. */
export function contrastRatio(a: string, b: string): number {
  const [light, darkest] = [luminance(a), luminance(b)].toSorted((x, y) => y - x)
  return (light + 0.05) / (darkest + 0.05)
}
