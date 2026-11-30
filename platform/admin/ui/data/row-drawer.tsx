import { contentText } from '../../server/page-language'
import { DrawerFrame } from './drawer-frame'
import { listHref, type ListState } from './list'

export type RowDrawerProps = {
  /** The row's key from ?open=, as the page read it with the rest of its list state. null: nothing is open, and nothing is drawn. */
  open: string | null
  /** The row's name: "Your invoice from WSLATL". */
  title: string
  /** The title's language, when it is content in another language than the page's. */
  titleLang?: string
  /** A StatusBadge. */
  status?: React.ReactNode
  /** "Open full page", when the row has its own detail page. */
  fullPageHref?: string
  /**
   * The rows before and after this one in the list's current order and
   * sort, by key, null at either end, with the app's own whole words for
   * each ("Previous message", "Next message"), never a kit word joined to
   * the app's noun, since other languages change the adjective with it.
   */
  neighbours?: { previous: string | null; next: string | null; labels: { previous: string; next: string } }
  /** md 480px, lg 640px (a relay transcript needs 640). */
  size?: 'md' | 'lg'
  /** The row's own actions: "Retry now", "Give up". */
  actions?: React.ReactNode
  /** The list it opens over: its address, with the row open or closed. */
  list: ListState
  /** The phone's back arrow, in the app's own words: "Back to the delivery log". */
  backLabel?: string
  /** Its sections: a DescriptionList, a Timeline, a LogList. */
  children: React.ReactNode
}

/**
 * A table row's details in this page (the admin UI spec, 4.38): the list's
 * own address plus ?open=<row key>, so the drawer keeps the list's filters,
 * survives a reload, can be shared, and closes with Back. The page reads
 * open with the rest of its list state, fetches that one row's details on
 * the server, and draws this with them, first in the page, so that without
 * script it is a plain section at the top with a link back to the list.
 * The frame is a client island; the content is the server's.
 */
export function RowDrawer({ open, title, titleLang, status, fullPageHref, neighbours, size, actions, list, backLabel, children }: RowDrawerProps) {
  if (open === null) return null
  const { t } = contentText()
  const at = (key: string | null) => (key === null ? null : listHref(list, { open: key, page: list.page }))
  return (
    <DrawerFrame
      title={title}
      titleLang={titleLang}
      status={status}
      fullPageHref={fullPageHref}
      fullPageLabel={t('ui.drawer.fullPage')}
      closeHref={listHref(list, { page: list.page })}
      previous={neighbours ? { href: at(neighbours.previous), label: neighbours.labels.previous } : undefined}
      next={neighbours ? { href: at(neighbours.next), label: neighbours.labels.next } : undefined}
      size={size}
      actions={actions}
      backLabel={backLabel}
    >
      {children}
    </DrawerFrame>
  )
}
