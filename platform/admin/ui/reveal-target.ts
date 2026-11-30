/**
 * The event a part that hides some of its content listens for (a Tabs
 * panel, the editor's folded details, a closed Disclosure), so a link to a
 * field inside it (an ErrorSummary's, an IssueList's Go to) shows the field
 * before it takes focus (the admin UI spec, 4.37 and 4.55). It bubbles
 * from the element itself, so the part around it hears it; each listener
 * shows its content at once (flushSync), so the focus that follows lands.
 */
export const revealEvent = 'admin-reveal'

/** Shows whatever hides an element, then focuses it. Native disclosures around it open too. */
export function revealTarget(element: HTMLElement | null, options?: FocusOptions): void {
  if (!element) return
  element.dispatchEvent(new CustomEvent(revealEvent, { bubbles: true }))
  for (let parent = element.parentElement; parent; parent = parent.parentElement) {
    if (parent instanceof HTMLDetailsElement && !parent.open) parent.open = true
  }
  element.focus(options)
}
