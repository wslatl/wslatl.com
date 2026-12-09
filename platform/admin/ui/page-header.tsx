import Link from 'next/link'
import { cn } from '../../lib/cn'
import { contentText } from '../server/page-language'
import { Icon } from './icon'
import { type } from './type'

/** A page before this one in the trail: its name and its address. */
export type Crumb = { label: string; href: string }

export type PageHeaderProps = {
  /** The page's h1. */
  title: React.ReactNode
  /** page (the default): the page's name, in the serif. data: a record's own title (a subject, a host, an address), in Geist and never hyphenated. */
  titleKind?: 'page' | 'data'
  /** The title's language when it is not the page's, such as an English guide's title in a German admin. */
  titleLang?: string
  /** One or two sentences, at most 65 characters a line. */
  description?: React.ReactNode
  /** The trail before this page, never the Overview. Detail pages only: the sidebar already says where a top-level page is. */
  breadcrumbs?: readonly Crumb[]
  /** A StatusBadge after the title, on a detail page. */
  status?: React.ReactNode
  /** One line under the description: an ID with Copy, when it was made and changed. */
  meta?: React.ReactNode
  /** At most one primary Button and two others. */
  actions?: React.ReactNode
  /** A TabNav, drawn as the header's last row. */
  tabs?: React.ReactNode
  className?: string
}

// 24px tall at the least, the smallest target the admin draws (2.7): the trail's line is 20px.
const crumbLink =
  'rounded-md py-0.5 transition-control hover:text-foreground hover:underline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring'

/**
 * How every admin page starts (the admin UI spec, 4.2): the public page
 * start (a breadcrumb, a serif title, a sentence or two, left-aligned) at
 * the size of a tool, with the page's actions.
 *
 * - The trail shows whole once the page is 640px wide, in Secondary with
 *   chevrons, the current page as plain text; narrower, only the parent, as
 *   a back link. It is a nav named "Breadcrumb", holding a list.
 * - The title row: the one h1 and the status after it, and the actions at
 *   the right from a 640px page, under the description below that, where
 *   one or two buttons share the row and grow. Actions never truncate.
 * - The description 8px under the title, the meta line 8px under that,
 *   tabs 24px under the rest over the header's bottom rule.
 *
 * The h1 takes focus when a page is opened from a link, so a keyboard
 * starts at what changed; it draws no ring for that. Rendered on the server.
 */
export function PageHeader({ title, titleKind = 'page', titleLang, description, breadcrumbs = [], status, meta, actions, tabs, className }: PageHeaderProps) {
  const { t } = contentText()
  const parent = breadcrumbs.at(-1)
  return (
    <header className={cn('flex min-w-0 flex-col', tabs !== undefined && 'border-b', className)}>
      {parent && (
        <nav aria-label={t('ui.breadcrumb')} className="mb-3 text-sm text-muted-foreground print:hidden">
          <ol className="hidden flex-wrap items-center gap-x-1.5 gap-y-1 @min-[40rem]/page:flex">
            {breadcrumbs.map((crumb) => (
              <li key={crumb.href} className="flex min-w-0 items-center gap-1.5">
                <Link href={crumb.href} className={crumbLink}>
                  {crumb.label}
                </Link>
                <Icon name="chevron-right" className="size-3.5 text-subtle-foreground" />
              </li>
            ))}
            <li aria-current="page" lang={titleLang} className="min-w-0 font-medium text-foreground wrap-anywhere">
              {title}
            </li>
          </ol>
          <p className="@min-[40rem]/page:hidden">
            <Link href={parent.href} className={cn(crumbLink, 'inline-flex items-center gap-1 py-1 pointer-coarse:min-h-11 pointer-coarse:py-2.5')}>
              <Icon name="chevron-left" className="size-3.5" />
              {parent.label}
            </Link>
          </p>
        </nav>
      )}
      <div className="flex flex-col gap-4 @min-[40rem]/page:flex-row @min-[40rem]/page:items-start @min-[40rem]/page:justify-between @min-[40rem]/page:gap-6">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
            <h1 tabIndex={-1} lang={titleLang} className={cn(titleKind === 'data' ? type.recordTitle : type.title, 'min-w-0 text-foreground outline-none')}>
              {title}
            </h1>
            {status}
          </div>
          {description !== undefined && <div className={cn(type.description, 'mt-2')}>{description}</div>}
          {meta !== undefined && <div className={cn(type.meta, 'mt-2 flex flex-wrap items-center gap-x-3 gap-y-1')}>{meta}</div>}
        </div>
        {actions !== undefined && (
          <div className="flex flex-wrap items-center gap-2 *:grow @min-[40rem]/page:shrink-0 @min-[40rem]/page:*:grow-0 print:hidden">{actions}</div>
        )}
      </div>
      {tabs !== undefined && <div className="mt-6 -mb-px">{tabs}</div>}
    </header>
  )
}
