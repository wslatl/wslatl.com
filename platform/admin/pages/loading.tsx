// Every folder under app/admin/(signed-in)/ with a page.tsx holds a
// loading.tsx of one line, the skeleton that matches its page:
//   export { ListLoading as default } from '@/platform/admin/pages/loading'
// and app/admin/(signed-in)/loading.tsx catches any folder that has none:
//   export { PageLoading as default } from '@/platform/admin/pages/loading'
import { PageSkeleton } from '../ui/skeleton'

/**
 * What a click shows at once, while the next page is on its way (the
 * admin UI spec, 3.11): its real heading, the label of the sidebar row
 * being opened, and the outlines of its parts, with grey blocks inside
 * them after 300ms, so a fast page never flashes them. The shell stays
 * where it is, so nothing but the page area changes.
 */

/** The Overview: four tiles, what needs attention, this site. */
export function OverviewLoading() {
  return <PageSkeleton kind="overview" />
}

/** A list: the toolbar and the table's rows. */
export function ListLoading() {
  return <PageSkeleton kind="list" />
}

/** One record: its details and the side column. */
export function DetailLoading() {
  return <PageSkeleton kind="detail" />
}

/** A settings page: the list of its sections, and its sections of fields. */
export function SettingsLoading() {
  return <PageSkeleton kind="settings" />
}

/** The long-form editor: the text, the preview and the details. */
export function EditorLoading() {
  return <PageSkeleton kind="editor" />
}

/** Any other page, and every folder without a loading.tsx of its own. */
export function PageLoading() {
  return <PageSkeleton kind="page" />
}

export default PageLoading
