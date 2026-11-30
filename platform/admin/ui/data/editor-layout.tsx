import { viewPref } from '../../server/view-prefs'
import { EditorFrame, type SaveStateProps } from './editor-frame'

export type { SaveState, SaveStateProps } from './editor-frame'

export type EditorLayoutProps = {
  /** A PageHeader: breadcrumbs, the title, EditorSaveBadge as its status, actions. */
  header: React.ReactNode
  /** "Write": usually a mono Textarea. */
  source: { label: string; node: React.ReactNode }
  /** "Preview": the app's own server-drawn preview, or its island that redraws it (useLivePreview). */
  preview: { label: string; node: React.ReactNode; busy?: boolean; title?: string; description?: string }
  /** The fields beside the text: a metadata panel. */
  details: { label: string; node: React.ReactNode }
  /** The save card, always first in the details column. */
  save: SaveStateProps
  /** An IssueList. */
  issues?: React.ReactNode
  /** The app's own cards after the rest. */
  extras?: React.ReactNode
  /** Names the remembered split and column state. */
  id: string
}

/**
 * A long text beside its live preview, with a sticky column for its fields
 * and actions, that folds on a phone (the admin UI spec, 4.55, and 6.4's
 * wireframes): the knowledge base's guide editor, an announcement, an
 * incident's update. Put it in a Page width="full", inside the Form that
 * saves it. Its split, its tabs and whether its details are folded are
 * read from this browser's view preferences here, so the first paint is
 * right; the island does the rest.
 */
export async function EditorLayout({ id, ...props }: EditorLayoutProps) {
  const view = await viewPref(id)
  return <EditorFrame id={id} {...props} view={view} />
}
