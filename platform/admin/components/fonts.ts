import { Geist, Geist_Mono, Instrument_Serif } from 'next/font/google'

/**
 * The admin's three faces, with the variable names tokens.css reads. Geist
 * for everything; Geist Mono for release tags, commits, hosts and the
 * updater log, which the sign-in page shows none of, so it is not
 * preloaded, and until it arrives the system's own monospace stands in
 * rather than a stretched Arial; Instrument Serif, in italic alone, for a
 * page's title, as on the public pages.
 */
export const geist = Geist({ subsets: ['latin'], variable: '--font-sans' })

export const geistMono = Geist_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  preload: false,
  adjustFontFallback: false,
  fallback: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'Consolas', 'monospace'],
})

/** Only ever set in italic, for page titles, so the upright face is not loaded at all. */
export const instrumentSerif = Instrument_Serif({ subsets: ['latin'], weight: '400', style: 'italic', variable: '--font-serif' })
