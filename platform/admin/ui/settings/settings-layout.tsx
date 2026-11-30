import { cn } from '../../../lib/cn'
import { contentText } from '../../server/page-language'
import { SectionNav } from './section-nav'

export type SettingsLayoutProps = {
  /** The page's sections in order, for "On this page": each SettingsSection's id and title. */
  sections: readonly { id: string; title: string }[]
  /** The form, its sections stacked in one 720px column. */
  children: React.ReactNode
  className?: string
}

/**
 * A settings page's body (the admin UI spec, 5.1 and 6.2): one form in a
 * 720px column, and once the page is 960px wide and has more than three
 * sections, "On this page" at its left, which stays in view and marks the
 * section being read. Under that, or with three sections or fewer, the
 * column alone. Rendered on the server; only the mark is an island.
 */
export function SettingsLayout({ sections, children, className }: SettingsLayoutProps) {
  const { t } = contentText()
  const listed = sections.length > 3
  return (
    <div className={cn('min-w-0', listed && '@min-[60rem]/page:grid @min-[60rem]/page:grid-cols-[13rem_minmax(0,45rem)] @min-[60rem]/page:gap-8', className)}>
      {listed && (
        <div className="hidden @min-[60rem]/page:block">
          <div className="sticky top-6">
            <SectionNav label={t('ui.onThisPage')} sections={sections} />
          </div>
        </div>
      )}
      {/* Sections 24px apart on a phone, 32px from 640px, whether they sit in a form or straight here. */}
      <div className="flex min-w-0 max-w-[45rem] flex-col gap-6 sm:gap-8 [&>form]:gap-6 sm:[&>form]:gap-8">{children}</div>
    </div>
  )
}
