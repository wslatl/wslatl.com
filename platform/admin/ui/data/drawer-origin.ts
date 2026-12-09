/**
 * The list a row was opened from in this tab, so closing its drawer goes
 * Back to it rather than adding the list again on top of the history: one
 * entry for opening, and Back closes it (the admin UI spec, 4.38). Kept
 * apart from the drawer's own frame, which a table loads only when a row
 * is opened.
 */
let openedFrom: string | null = null

/** A table's frame says which list it opened a row from, as it opens it. */
export function markOpenedFrom(listAddress: string): void {
  openedFrom = listAddress
}

/** True once, when the drawer closes to the very list it was opened from: then Back is the way to close it. */
export function closesByBack(to: string): boolean {
  if (openedFrom !== to) return false
  openedFrom = null
  return true
}
