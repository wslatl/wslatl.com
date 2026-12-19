/**
 * What ReviewQueue holds an item to before it lets the owner say yes. The
 * admin's CSP allows images from 'self' and data: only, so a thumbnail is
 * drawn from a data: URL the server already fetched, and nothing else.
 */
export const altMin = 3
export const altMax = 140

/** A data: image URL, the only kind a preview may be drawn from. */
export function isThumbnail(url: unknown): url is string {
  return typeof url === 'string' && /^data:image\/[a-z0-9.+-]+[;,]/i.test(url)
}

/** A link a person may follow from the admin: http or https, never javascript: or data:. */
export function safeHref(url: unknown): string | null {
  return typeof url === 'string' && /^https?:\/\//i.test(url) ? url : null
}

/** Whether the alt text, as typed, is long enough and not too long once trimmed. */
export function altValid(alt: string): boolean {
  const length = alt.trim().length
  return length >= altMin && length <= altMax
}
