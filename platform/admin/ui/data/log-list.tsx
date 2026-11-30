import { useId } from 'react'
import { contentText } from '../../server/page-language'
import { LogListView, type LogListProps } from './log-view'

export type { LogLine, LogListProps } from './log-view'

/**
 * A log (the admin UI spec, 4.34): the updater's, a publish's, a
 * delivery's relay transcript. A well of mono lines that scrolls inside
 * itself and takes focus, with Wrap lines, Copy log and a level Select
 * above it. Its lines are drawn on the server; only the controls are an
 * island. For English-only lines on a page in another language, give
 * lang="en".
 */
export function LogList(props: LogListProps) {
  const { t, locale } = contentText()
  const made = useId().replace(/[^\w-]/g, '')
  return <LogListView {...props} t={t} locale={locale} made={`log${made}`} />
}
