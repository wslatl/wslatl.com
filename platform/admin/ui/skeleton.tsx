import { cn } from '../../lib/cn'
import { SkeletonHeading } from './skeleton-heading'
import { space } from './space'

export type SkeletonProps = {
  /** text: a line of text. title: a heading's line. block: an area, such as a chart or a field. circle: an avatar or an icon's circle. */
  shape: 'text' | 'title' | 'block' | 'circle'
  /** For text: how many lines; the last is shorter, as a paragraph's is. */
  lines?: number
  width?: '1/4' | '1/2' | '3/4' | 'full'
  /** For a block: 40px, 96px or 192px. */
  height?: 'sm' | 'md' | 'lg'
  className?: string
}

const widths = { '1/4': 'w-1/4', '1/2': 'w-1/2', '3/4': 'w-3/4', full: 'w-full' } as const
const heights = { sm: 'h-10', md: 'h-24', lg: 'h-48' } as const
const fill = 'admin-skeleton block bg-muted'

/**
 * A grey stand-in for content that is on its way (the admin UI spec,
 * 4.30), at the real content's size so nothing jumps when it arrives. Its
 * widths come from a fixed set of classes, never a style. Hidden from
 * screen readers: the LoadingRegion around it says what is loading. It
 * fades in after 300ms and shimmers slowly (admin.css), so a fast load
 * never flashes it.
 */
export function Skeleton({ shape, lines = 1, width = 'full', height = 'md', className }: SkeletonProps) {
  if (shape === 'text' && lines > 1) {
    return (
      <span aria-hidden="true" className={cn('flex flex-col gap-2', widths[width], className)}>
        {Array.from({ length: Math.min(lines, 20) }, (_, line) => (
          <span key={line} className={cn(fill, 'h-3.5 rounded-full', line === lines - 1 ? 'w-3/4' : 'w-full')} />
        ))}
      </span>
    )
  }
  const shapes = {
    text: cn('h-3.5 rounded-full', widths[width]),
    title: cn('h-8 rounded-full', widths[width]),
    block: cn('rounded-md', heights[height], widths[width]),
    circle: 'size-10 shrink-0 rounded-full',
  }
  return <span aria-hidden="true" className={cn(fill, shapes[shape], className)} />
}

/**
 * Something on its way, said once to screen readers ("Loading monitors")
 * while its stand-ins are hidden from them. The stand-ins are the part
 * being replaced, so they are the busy part; the sentence sits beside them,
 * where nothing holds it back.
 */
export function LoadingRegion({ label, children, className }: { label: string; children: React.ReactNode; className?: string }) {
  return (
    <div className={className}>
      {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an explicit status role is announced more reliably across screen readers than <output>'s implicit one */}
      <p role="status" className="sr-only">
        {label}
      </p>
      <div aria-hidden="true" aria-busy="true">
        {children}
      </div>
    </div>
  )
}

const frame = 'card'

/** A card's outline, drawn at once, with stand-ins inside it. */
function Frame({ className, children }: { className?: string; children: React.ReactNode }) {
  return <div className={cn(frame, 'flex flex-col gap-4 p-4 @min-[40rem]/page:p-6', className)}>{children}</div>
}

function Rows({ count }: { count: number }) {
  return (
    <div className="flex flex-col divide-y">
      {Array.from({ length: count }, (_, row) => (
        <div key={row} className="grid gap-2 py-3.5 @min-[40rem]/page:grid-cols-[2fr_1fr_1fr_1fr] @min-[40rem]/page:gap-4">
          <Skeleton shape="text" width="3/4" />
          <Skeleton shape="text" width="1/2" />
          <Skeleton shape="text" width="1/2" className="hidden @min-[40rem]/page:block" />
          <Skeleton shape="text" width="1/4" className="hidden @min-[40rem]/page:block" />
        </div>
      ))}
    </div>
  )
}

function Fields({ count }: { count: number }) {
  return (
    <div className="flex flex-col gap-6">
      {Array.from({ length: count }, (_, field) => (
        <div key={field} className="flex flex-col gap-2">
          <Skeleton shape="text" width="1/4" />
          <Skeleton shape="block" height="sm" />
        </div>
      ))}
    </div>
  )
}

/** What each kind of page looks like while it loads, at its real sizes. */
const bodies = {
  list: (
    <>
      <div className="flex flex-wrap gap-3">
        <Skeleton shape="block" height="sm" className="w-full @min-[40rem]/page:w-64" />
        <Skeleton shape="block" height="sm" className="w-28" />
        <Skeleton shape="block" height="sm" className="w-28" />
      </div>
      <Frame className="gap-0 py-1 @min-[40rem]/page:py-2">
        <Rows count={8} />
      </Frame>
    </>
  ),
  settings: (
    <div className="grid gap-8 @min-[60rem]/page:grid-cols-[14rem_minmax(0,1fr)]">
      <div className="hidden flex-col gap-3 @min-[60rem]/page:flex">
        <Skeleton shape="text" lines={5} />
      </div>
      <div className="flex flex-col gap-6 @min-[40rem]/page:gap-8">
        {[3, 2].map((count, section) => (
          <Frame key={section}>
            <Skeleton shape="text" width="1/4" className="h-4" />
            <Fields count={count} />
          </Frame>
        ))}
      </div>
    </div>
  ),
  detail: (
    <div className="grid gap-6 @min-[60rem]/page:grid-cols-[minmax(0,1fr)_20rem] @min-[60rem]/page:gap-8">
      <Frame>
        {Array.from({ length: 5 }, (_, row) => (
          <div key={row} className="grid gap-2 @min-[40rem]/page:grid-cols-[1fr_2fr]">
            <Skeleton shape="text" width="1/2" />
            <Skeleton shape="text" width="3/4" />
          </div>
        ))}
      </Frame>
      <Frame>
        <Skeleton shape="text" width="1/2" className="h-4" />
        <Skeleton shape="text" lines={4} />
      </Frame>
    </div>
  ),
  overview: (
    <>
      <div className="grid gap-4 @min-[30rem]/page:grid-cols-2 @min-[60rem]/page:grid-cols-4">
        {Array.from({ length: 4 }, (_, tile) => (
          <Frame key={tile} className="gap-3">
            <Skeleton shape="text" width="1/2" />
            <Skeleton shape="title" width="1/4" />
            <Skeleton shape="text" width="3/4" />
          </Frame>
        ))}
      </div>
      <Frame>
        <Skeleton shape="text" width="1/4" className="h-4" />
        <Rows count={3} />
      </Frame>
      <Frame>
        <Skeleton shape="text" width="1/4" className="h-4" />
        <Skeleton shape="text" lines={2} />
      </Frame>
    </>
  ),
  editor: (
    <div className="grid gap-4 @min-[55rem]/page:grid-cols-2 @min-[80rem]/page:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_18rem]">
      <Skeleton shape="block" height="lg" className="h-[60dvh]" />
      <Skeleton shape="block" height="lg" className="hidden h-[60dvh] @min-[55rem]/page:block" />
      <Skeleton shape="block" height="lg" className="hidden h-[60dvh] @min-[80rem]/page:block" />
    </div>
  ),
  page: (
    <>
      <Frame>
        <Skeleton shape="text" width="1/4" className="h-4" />
        <Skeleton shape="text" lines={3} />
      </Frame>
      <Frame>
        <Skeleton shape="text" width="1/4" className="h-4" />
        <Skeleton shape="text" lines={2} />
      </Frame>
    </>
  ),
} as const

export type PageSkeletonProps = {
  /** Which page it stands in for: what the route's loading.tsx renders. */
  kind: keyof typeof bodies
  /** The page's real h1. Left out, the label of the sidebar row being opened. */
  title?: string
}

/**
 * A whole page while it loads, as a route's loading.tsx shows it (the
 * admin UI spec, 3.11): the real heading and the outlines of the page's
 * cards at once, the grey blocks inside them after 300ms. It takes the
 * width an app's pages take by default, the editor the whole area.
 */
export function PageSkeleton({ kind, title }: PageSkeletonProps) {
  return (
    <div
      data-skeleton={kind}
      {...(kind === 'editor' ? { 'data-admin-page': '' } : {})}
      className={cn('@container/page flex w-full flex-col', space.page, kind === 'editor' && 'max-w-none')}
    >
      <div className="flex flex-col gap-4 @min-[40rem]/page:flex-row @min-[40rem]/page:items-start @min-[40rem]/page:justify-between">
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <SkeletonHeading title={title} />
          <Skeleton shape="text" width="1/2" className="max-w-[65ch]" />
        </div>
        {kind !== 'detail' && kind !== 'page' && <Skeleton shape="block" height="sm" className="w-36 shrink-0" />}
      </div>
      <div aria-hidden="true" aria-busy="true" className={cn('flex flex-col', space.page)}>
        {bodies[kind]}
      </div>
    </div>
  )
}
