/**
 * The address a page's share card is fetched from. Bump the version when the
 * card's design changes: Discord, X and Slack keep a card by its address, so
 * a new address is the only way to make them draw it again. The route
 * ignores `v`.
 */
export const SHARE_CARD_VERSION = '2'

/** `/og?path=/pricing&locale=es&v=2`: apps build card addresses with this, never by hand. */
export function shareCardPath(path: string, locale: string): string {
  return `/og?${new URLSearchParams({ path, locale, v: SHARE_CARD_VERSION })}`
}
