/**
 * The admin's spacing and layout values, as Tailwind classes (the admin UI
 * spec, section 2.3). A 4px grid on Tailwind's own steps: 8px between a
 * label block and its control, 16px of card padding on a phone, 24px
 * between fields, 32px between sections. Half steps (2px, 6px) only between
 * a label and what belongs to it.
 *
 * Inside a page, sizes answer to the container, not the window: the same
 * page is about 700px wide beside the sidebar at 1024 and about 940px wide
 * with the sidebar hidden. The page is named `page`, a section `section`, a
 * card `card`, so `@min-[40rem]/page:` reads "from a 640px page".
 */
export const space = {
  /** The shell's gutters: 16px under 640px, 24px from 640px, 32px from 1024px. */
  gutter: 'px-4 sm:px-6 lg:px-8',
  /** Above the page: 24px, 32px from 768px. */
  pageTop: 'pt-6 md:pt-8',
  /** Below the page: 64px, and the phone's safe area. */
  pageBottom: 'pb-[calc(4rem+env(safe-area-inset-bottom))]',
  /** Between a page's header and its sections, and between sections: 24px on phones, 32px. */
  page: 'gap-6 sm:gap-8',
  /** Between fields: 24px in pages and sections, 16px in dialogs and drawers. */
  fields: 'gap-6',
  dialogFields: 'gap-4',
  /** Between tiles and cards in a grid. */
  grid: 'gap-4',
  /** A card's padding: 16px, and 24px from a 560px card. */
  card: 'p-4 @min-[35rem]/card:p-6',
} as const

/** How wide a page may grow: 720px for a form on its own, 1200px for most pages, or the whole content area. */
export const pageWidths = {
  narrow: 'max-w-[45rem]',
  default: 'max-w-[75rem]',
  full: 'max-w-none',
} as const

export type PageWidth = keyof typeof pageWidths
