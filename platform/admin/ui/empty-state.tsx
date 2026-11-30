import { contentText } from '../server/page-language'
import { EmptyStateView, type EmptyStateProps } from './empty-state-view'

export type { EmptyStateKind, EmptyStateProps } from './empty-state-view'

/**
 * What a list or a part of a page shows when it has nothing to show (the
 * admin UI spec, 4.29): a centred column, at most 440px, with the kind's
 * icon in a 48px circle, a heading, a sentence and a way forward. It takes
 * the place of a table and its headers whole, so a screen reader never
 * walks an empty table. An error has its own words, tone and "Try again",
 * so it never looks like there is simply nothing. Rendered on the server,
 * in the page's language.
 */
export function EmptyState(props: EmptyStateProps) {
  const { t } = contentText()
  return <EmptyStateView {...props} t={t} />
}
