/**
 * The admin's type scale, as the Tailwind classes each role takes, so one
 * text style does one job on every page of every app (the admin UI spec,
 * section 2.2). Sentence case everywhere; numbers in a column or that
 * change are tabular.
 *
 * - title: a page's name ("Monitors", "Settings"), in Geist like every
 *   other admin heading: one type system, and the serif stays for the public
 *   pages' titles and the slogan.
 *   It balances and hyphenates in the page's language, so the Page's lang
 *   must be right.
 * - recordTitle: a title that is data (a message's subject, a host, an
 *   address), in Geist and never hyphenated, since a hyphen the browser
 *   adds to api-eu.wslatl.com would read as part of the host. It breaks
 *   only where the text allows, and anywhere when a value is too long.
 * - code: a version, host or setting name in a chip, so a bare .env never
 *   reads as " .env".
 */
export const type = {
  title: 'font-sans text-2xl font-semibold tracking-[-0.01em] text-balance hyphens-auto sm:text-[28px]/9',
  recordTitle: 'font-sans text-3xl font-semibold tracking-[-0.01em] text-balance hyphens-manual wrap-anywhere sm:text-4xl',
  dialogTitle: 'text-lg font-semibold',
  sectionTitle: 'text-base font-semibold text-balance',
  subheading: 'text-sm font-semibold',
  body: 'text-sm',
  prose: 'max-w-[68ch] text-base leading-relaxed',
  label: 'text-sm font-medium',
  description: 'max-w-[65ch] text-sm text-pretty text-muted-foreground',
  help: 'max-w-[60ch] text-[13px]/[18px] text-pretty text-muted-foreground',
  meta: 'text-xs text-subtle-foreground',
  number: 'text-3xl font-semibold tabular-nums',
  data: 'text-sm tabular-nums',
  code: 'rounded-md bg-muted px-1.5 py-0.5 font-mono text-[0.9em] wrap-anywhere',
  log: 'font-mono text-xs leading-5',
} as const

export type TypeRole = keyof typeof type
