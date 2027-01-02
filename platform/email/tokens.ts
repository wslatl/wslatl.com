/**
 * Every colour, face and size the email frame and its parts are drawn with.
 * The values are the billing panel's (its MailTheme and its mail
 * components), the look the owner picked for every WSLATL email, with
 * WSLATL's own header colour. The frame and the parts read them here and
 * hold no colour or size of their own, so a change made here reaches every
 * email of every app.
 *
 * Light values are written inline on every element, since many clients drop
 * a style block. The dark values go in the frame's dark-mode block, which
 * the clients that have a dark mode apply over them.
 */

type Frozen<T> = { readonly [K in keyof T]: Frozen<T[K]> }

function freeze<T extends object>(value: T): Frozen<T> {
  for (const inner of Object.values(value)) if (typeof inner === 'object' && inner !== null) freeze(inner)
  return Object.freeze(value) as Frozen<T>
}

/** The card's width. 600 pixels is the size every client handles well. */
export const EMAIL_WIDTH = 600

/** The phone rules apply at this width and under. */
export const PHONE_WIDTH = 620

/**
 * The media query that opens the frame's dark-mode block, exactly as the
 * frame writes it. An admin preview swaps it for `@media all` (forceDark)
 * to show the dark version in any browser.
 */
export const DARK_MEDIA = '@media (prefers-color-scheme: dark)'

/** The phone rules' media query. */
export const PHONE_MEDIA = `@media only screen and (max-width: ${PHONE_WIDTH}px)`

/** The light colours, written inline. `brand`, `brandDark` and `header` are defaults an app's brand may replace. */
export const color = freeze({
  canvas: '#f1f5f9',
  surface: '#ffffff',
  surfaceMuted: '#f8fafc',
  border: '#e5e7eb',
  header: '#0F090B',
  headerBorder: '#1e2936',
  headerText: '#f9fafb',
  headerMuted: '#94a3b8',
  brand: '#0079CE',
  brandDark: '#005fa3',
  link: '#0067b0',
  heading: '#111827',
  body: '#374151',
  /**
   * The quiet grey of small print, labels and notes: billing's #6b7280 a
   * shade darker, so it reads at 4.5:1 or more on every light surface and
   * tone it is drawn on, the 11px reason line included
   * (tests/email/contrast.test.ts holds every pair to it).
   */
  muted: '#646b79',
  /** The bar between links on one line. It carries no words, and screen readers skip it, so it can be lighter than any text. */
  separator: '#9ca3af',
  /** Words and marks on the brand colour: the button's label, a finished step's tick. */
  onBrand: '#ffffff',
})

/** The five tones a callout, a pill, a highlight or a summary value can take. */
export const TONES = ['success', 'info', 'warning', 'danger', 'neutral'] as const

export type Tone = (typeof TONES)[number]

export type ToneColors = { readonly text: string; readonly background: string; readonly border: string }

/** Each tone's text, background and border in the light version. */
export const tone: Readonly<Record<Tone, ToneColors>> = freeze({
  success: { text: '#15803d', background: '#f0fdf4', border: '#bbf7d0' },
  info: { text: '#1d4ed8', background: '#eff6ff', border: '#bfdbfe' },
  warning: { text: '#b45309', background: '#fffbeb', border: '#fde68a' },
  danger: { text: '#b91c1c', background: '#fef2f2', border: '#fecaca' },
  neutral: { text: '#374151', background: '#f3f4f6', border: '#e5e7eb' },
})

/** The dark version's colours, applied by the dark-mode block over the light ones. */
export const dark = freeze({
  canvas: '#0b0f14',
  card: '#111827',
  border: '#1f2937',
  footer: '#0d131b',
  heading: '#f9fafb',
  text: '#d1d5db',
  muted: '#9ca3af',
  separator: '#6b7280',
  box: '#0f172a',
  divider: '#1f2937',
  link: '#60b4f0',
  /** The inside of a step's ring. */
  step: '#111827',
})

/** Each tone in the dark version: a dark tinted background and border, with light text. */
export const darkTone: Readonly<Record<Tone, ToneColors>> = freeze({
  success: { text: '#86efac', background: '#0b2416', border: '#14532d' },
  info: { text: '#93c5fd', background: '#0c1d33', border: '#1e3a5f' },
  warning: { text: '#fcd34d', background: '#2a1d06', border: '#5c3d0b' },
  danger: { text: '#fca5a5', background: '#2b0f12', border: '#5f1d22' },
  neutral: { text: '#e5e7eb', background: '#1f2937', border: '#374151' },
})

/** System faces only: no web font is ever loaded. */
export const font = freeze({
  sans: "-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Helvetica,Arial,sans-serif",
  mono: "ui-monospace,SFMono-Regular,Menlo,Consolas,'Courier New',monospace",
  /** What Outlook for Windows is made to use, in the frame's mso block. */
  outlook: "'Segoe UI', Arial, sans-serif",
  /** What it uses for codes and IDs, which must stay monospace there too. */
  outlookMono: "Consolas, 'Courier New', monospace",
})

/**
 * What sits between links on one line: in the footer and in a row of links.
 * Billing uses a middle dot, which WSLATL never writes, so the kit uses a
 * spaced vertical bar. The space after the bar is an ordinary one, so a
 * long row (German, say) breaks after a bar on a phone instead of running
 * past the card; the one before it does not break, so no line starts with
 * a bar.
 */
export const separator = freeze({
  footer: '&nbsp;| ',
  links: '&nbsp;&nbsp;|&nbsp; ',
})

/**
 * Every size, in pixels unless it says otherwise, part by part. A padding
 * or margin is a CSS shorthand, as the part writes it. `space` is the room
 * under a part drawn as a table: it is the padding of a cell around it,
 * since Outlook for Windows draws no margin on a table.
 */
export const size = freeze({
  frame: {
    gutter: '32px 16px 40px',
    gutterPhone: '12px 8px 28px',
    radius: 12,
    border: 1,
    brandBar: 4,
  },
  preheader: {
    /** How many times the filler follows the preheader, so the inbox preview does not run on into the email. */
    filler: 60,
  },
  header: {
    padding: '18px 40px',
    paddingPhone: '16px 20px',
    logoHeight: 28,
    logoMaxWidth: 200,
    mark: 32,
    markGap: 10,
    name: { size: 15, line: 20, weight: 800, tracking: '-0.01em' },
    label: { size: 12, line: 16, weight: 600, tracking: '.04em' },
  },
  card: {
    padding: '36px 40px 32px',
    paddingPhone: '28px 20px 24px',
  },
  footer: {
    padding: '24px 40px 28px',
    paddingPhone: '20px 20px 24px',
    company: { size: 13, line: 19, weight: 700, margin: '0 0 4px' },
    text: { size: 12, line: 18 },
    small: { size: 11, line: 17 },
    addressMargin: '0 0 10px',
    contactsMargin: '0 0 10px',
    legalMargin: '0 0 12px',
    socialMargin: '0 0 12px',
    lineMargin: '0 0 6px',
    unsubscribeMargin: '10px 0 0',
    gatewayMargin: '6px 0 0',
  },
  heading: { size: 24, line: 31, weight: 800, tracking: '-0.02em', margin: '0 0 12px' },
  headingPhone: { size: 22, line: 28 },
  text: {
    body: { size: 16, line: 26 },
    small: { size: 14, line: 21 },
    /** The space under a paragraph. */
    margin: 16,
    /** The most a part may ask for under a paragraph. */
    maxMargin: 64,
  },
  button: {
    space: 20,
    /** The space above, as billing's margin gives it. */
    top: 8,
    radius: 8,
    padding: '14px 28px',
    size: 16,
    line: 20,
    weight: 700,
    border: 1,
    /** The spacers Outlook for Windows draws the button's padding with. */
    msoFontWidth: '150%',
    msoSpacer: 28,
    msoRaise: '28pt',
    msoTextRaise: '14pt',
  },
  /** The address written out under a button, by renderEmail. */
  address: { size: 13, line: 19, margin: '0 0 24px' },
  callout: {
    space: 24,
    radius: 8,
    border: 1,
    rule: 4,
    padding: '14px 18px',
    size: 14,
    line: 21,
    titleMargin: '0 0 4px',
    titleWeight: 700,
  },
  pill: {
    space: 14,
    radius: 999,
    border: 1,
    padding: '4px 12px',
    size: 12,
    line: 16,
    weight: 700,
    tracking: '.02em',
  },
  summary: {
    space: 24,
    top: 8,
    radius: 10,
    border: 1,
    padding: '14px 20px',
    labelWidth: '46%',
    heading: { size: 11, line: 16, weight: 700, tracking: '.06em', padding: '10px 0 6px', paddingFirst: '0 0 6px' },
    row: { size: 14, line: 21, labelPadding: '7px 12px 7px 0', valuePadding: '7px 0', weight: 600, monoWeight: 500 },
    total: { labelPadding: '9px 12px 7px 0', valuePadding: '9px 0 7px', labelSize: 14, labelLine: 21, labelWeight: 700, size: 20, line: 26, weight: 800 },
    stacked: { padding: '7px 0', labelSize: 13, labelLine: 18, labelMargin: '0 0 2px', size: 15, line: 22 },
    divider: { padding: '4px 0', height: 1 },
  },
  steps: {
    space: 24,
    gap: 14,
    column: 40,
    done: { size: 26, radius: 13, font: 13, line: 26, weight: 800 },
    ring: { size: 22, radius: 13, border: 2, font: 12, line: 22, nowWeight: 800, todoWeight: 700 },
    titleTop: 2,
    title: { size: 15, line: 22, weight: 700, todoWeight: 600 },
    note: { size: 13, line: 19, margin: '2px 0 0', nowWeight: 600 },
  },
  highlight: {
    space: 24,
    top: 4,
    radius: 10,
    border: 1,
    padding: '16px 20px',
    label: { size: 12, line: 16, weight: 700, tracking: '.06em', margin: '0 0 2px' },
    value: { size: 22, line: 29, weight: 800, margin: '0', marginWithNote: '0 0 4px' },
    code: { size: 30, line: 38, tracking: '.18em' },
    note: { size: 13, line: 19 },
  },
  quote: {
    space: 24,
    radius: 8,
    border: 1,
    rule: 4,
    padding: '14px 18px',
    who: { size: 13, line: 18, weight: 600, margin: '0 0 6px' },
    text: { size: 15, line: 24 },
  },
  bullets: {
    space: 20,
    column: 22,
    gap: '0 0 8px',
    mark: { size: 16, line: 24 },
    text: { size: 15, line: 24 },
  },
  divider: { space: 24, height: 1 },
  link: { weight: 600 },
  links: { margin: '0 0 24px', size: 14, line: 24 },
  strong: { weight: 700 },
  help: { size: 14, line: 21 },
  signOff: { mark: 32, gap: 12, size: 14, line: 21, socialMargin: '8px 0 0' },
  social: { icon: 24, size: 12, line: 24 },
})
