import { cn } from '../../lib/cn'

/**
 * The looks the admin's controls share, as class strings with no hooks and
 * nothing of the server's, so a server component (a table's toolbar) and a
 * client island (a TextInput, a Menu) draw one and the same box.
 */

/**
 * The box every one-line control is drawn in: 40px (44px to touch), the
 * Field fill and the control edge, 8px corners, and 16px text on a phone
 * or a touch screen so iOS does not zoom in. The focus ring is the box's,
 * drawn while the input inside has focus; read-only has no fill and the
 * decorative edge; in error the edge is the danger tone.
 */
export function controlBox({ invalid = false, readOnly = false, disabled = false }: { invalid?: boolean; readOnly?: boolean; disabled?: boolean }) {
  return cn(
    'relative flex min-h-10 min-w-0 items-center rounded-md border text-base transition-control pointer-coarse:min-h-11 sm:pointer-fine:text-sm',
    'has-[:focus-visible]:border-ring has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring',
    readOnly ? 'border-border bg-transparent' : 'border-input bg-field',
    !readOnly && !disabled && !invalid && 'hover:border-muted-foreground',
    invalid && 'border-danger',
    disabled && 'opacity-45',
  )
}

/** The input inside the box, which draws no ring of its own. */
export const innerInput =
  'min-h-[inherit] w-full min-w-0 flex-1 bg-transparent px-3 py-2 text-foreground outline-none placeholder:text-subtle-foreground disabled:cursor-not-allowed read-only:cursor-default'

/** A native select inside the box, with room at its end for the chevron. */
export const innerSelect = 'min-h-[inherit] w-full min-w-0 cursor-pointer appearance-none bg-transparent py-2 pr-10 pl-3 text-foreground outline-none disabled:cursor-not-allowed'

/**
 * One row of a Menu (the admin UI spec, 4.9): 36px (44px to touch), 8px
 * corners, an icon and a label that wraps. A row that cannot be used now
 * stays in its place, inactive but focusable, with its reason under it.
 * The ring sits inside the row, which the menu's edge would clip.
 */
export const menuItem = cn(
  'flex w-full min-h-9 items-start gap-2.5 rounded-md px-2.5 py-2 text-left text-sm font-medium text-foreground transition-control select-none pointer-coarse:min-h-11',
  'hover:bg-accent focus-visible:bg-accent focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
  'aria-disabled:cursor-not-allowed aria-disabled:text-disabled-foreground aria-disabled:hover:bg-transparent',
)

/** A chip that is a link (an active filter, a preset), in full corners on the Fill, 24px at the least. */
export const chipLink =
  'inline-flex min-h-6 max-w-full items-center gap-1 rounded-full border border-transparent bg-muted px-2.5 py-0.5 text-xs font-medium wrap-anywhere text-foreground transition-control hover:bg-accent hover:border-input focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-coarse:min-h-11'

/** A link in Secondary text that underlines on hover and focus, for metadata (4.10, quiet). */
export const quietLink =
  'rounded-md text-muted-foreground underline-offset-2 transition-control hover:text-foreground hover:underline focus-visible:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

/** The one surface for grouping: the kit's card frame (styles/surfaces.css), Surface with its border, 14px corners and the theme's depth. */
export const cardFrame = 'card'

/** A link inside a sentence: the link blue, underlined at 50% until hover. */
export const inlineLink = 'text-link underline decoration-link/50 underline-offset-2 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring rounded-md'
