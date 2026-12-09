/**
 * The admin's components, for an app's own admin pages: every admin page is
 * put together from these, so it looks like every other app's and needs no
 * CSS of its own (the admin UI spec, section 4).
 *
 *   import { Page, PageHeader, Section, Button } from '@/platform/admin/ui'
 *
 * Importing from this index loads every client part its components can reach,
 * on every page that does it: a page that needs little imports from the
 * modules instead (@/platform/admin/ui/page, /inline-alert, /form/form, and
 * so on; kit/admin/README.md lists them).
 *
 * These are server components wherever they can be. A client component of
 * the app's own imports from ./client instead, which holds only the parts a
 * browser can run, so nothing of the server's reaches its bundle:
 *
 *   import { Button, Badge } from '@/platform/admin/ui/client'
 */
export { Page, pickMessages, type PageProps } from './page'
export { PageHeader, type Crumb, type PageHeaderProps } from './page-header'
export { Section, type SectionProps } from './section'
export { Card, cardFrame, type CardProps } from './card'
export { Stat, StatGrid, statGridMost, type StatProps } from './stat'
export { DescriptionList, type DescriptionItem, type DescriptionListProps } from './description-list'
export { InlineAlert, Banner, type InlineAlertProps } from './inline-alert'
export { EmptyState, type EmptyStateKind, type EmptyStateProps } from './empty-state'
export { PageSkeleton, type PageSkeletonProps } from './skeleton'
export { RelativeTime, type RelativeTimeProps } from './relative-time'
export { NeedsSettings, withNameChips, type NeedsSettingsProps } from './needs-settings'
export { SettingsLayout, type SettingsLayoutProps } from './settings/settings-layout'
export { SettingsSection, type SettingsSectionProps } from './settings/settings-section'
export { SettingsUnit, type SettingsUnitProps, type UnitSource } from './settings/settings-unit'

// The data family, as server pages draw it (the admin UI spec, 4.31 to 4.38, 4.50 and 4.55).
export { Table, clientRowLimit, wideHiddenOf, type BulkAction, type Column, type TableProps } from './data/table'
export { Pagination, type PaginationProps } from './data/pagination'
export { TabNav, type TabNavProps } from './data/tab-nav'
export { Timeline, Steps, type TimelineItem, type TimelineProps } from './data/timeline'
export { LogList } from './data/log-list'
export { DiffView, ChangeList, type ChangedFile, type DiffViewProps } from './data/diff-view'
export { RowDrawer, type RowDrawerProps } from './data/row-drawer'
export { EditorLayout, type EditorLayoutProps } from './data/editor-layout'
export * from './client'
