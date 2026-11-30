/**
 * The share card's look, the owner's own design: shared by the per-page card
 * (card.tsx) and the slogan card (slogan-card.mjs), so every WSLATL card has
 * the same black, the same two corner lights and the same bar. Plain values,
 * as Satori reads them: hex and rgba, no oklch.
 */

export const CARD_WIDTH = 1200
export const CARD_HEIGHT = 630

/** The page itself: pure black, as every site shows. */
export const CARD_BACKGROUND = '#000000'
export const CARD_TITLE = '#EDEDED'
export const CARD_DESCRIPTION = '#A1A1A1'
/** A kicker above a page's title: the sites' link blue. */
export const CARD_KICKER = '#26A9F1'

/**
 * The two corner lights: cyan in the top right and a stronger violet in the
 * bottom right, each fading out toward the middle. Away from the lockup, whose
 * corner stays solid black. No grid, no grain.
 */
export const CARD_LIGHTS = [
  'radial-gradient(ellipse 52% 70% at 100% 0%, rgba(0, 187, 252, 0.52), rgba(0, 187, 252, 0) 72%)',
  'radial-gradient(ellipse 56% 78% at 100% 100%, rgba(80, 0, 248, 0.62), rgba(80, 0, 248, 0) 72%)',
].join(', ')

/** The bar along the bottom edge: the wordmark's gradient, violet to cyan. */
export const CARD_BAR = 'linear-gradient(90deg, #7879F2, #23C7E5)'
export const CARD_BAR_HEIGHT = 8

/** "actually" in the sites' dark-theme gradient, in sRGB. */
export const CARD_ACCENT = 'linear-gradient(135deg, #1fc6ff, #496fff)'

/** The lockup ("WSLATL", "Private Hosting"), at the owner's scale: about 27% of the card's width. */
export const CARD_LOCKUP_WIDTH = 320
export const CARD_LOCKUP_HEIGHT = 91

/**
 * The app cards (Billing, Knowledge Base, Status, Notifications) keep the
 * smaller lockup, with the app's name beside it, and a slightly smaller
 * slogan: the owner's large scale is for the main brand card alone.
 */
export const APP_CARD_LOCKUP_WIDTH = 224
export const APP_CARD_LOCKUP_HEIGHT = 64

/** The slogan's sizes: the main brand card, and an app card. */
export const SLOGAN_SIZES = Object.freeze({
  main: { headline: 104, accent: 118, spacing: -2.8, gap: 44 },
  app: { headline: 100, accent: 112, spacing: -2.7, gap: 58 },
})
