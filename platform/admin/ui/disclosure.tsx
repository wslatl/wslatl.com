import { cn } from '../../lib/cn'
import { Icon } from './icon'

export type DisclosureProps = {
  /** What is folded away: "Show 24 unchanged lines", "Technical details". */
  summary: string
  /** After the summary, in Secondary: "18 more lines". */
  count?: string
  defaultOpen?: boolean
  /** default: in an 8px box with the decorative edge. quiet: the line alone, for use inside a card. */
  tone?: 'default' | 'quiet'
  /** The summary's language, when it is not the page's. */
  lang?: string
  className?: string
  children: React.ReactNode
}

/**
 * A long explanation folded away until wanted (the admin UI spec, 4.48):
 * a native details and summary, so it works with no script and reads as a
 * button with its state. The chevron turns down when it is open, and stays
 * still with reduced motion. Fold what is true but not needed to act, never
 * what is needed. Rendered on the server.
 */
export function Disclosure({ summary, count, defaultOpen = false, tone = 'default', lang, className, children }: DisclosureProps) {
  return (
    <details open={defaultOpen || undefined} className={cn('group/disclosure min-w-0', tone === 'default' && 'rounded-md border px-3 py-2', className)}>
      <summary
        lang={lang}
        className="flex min-h-6 cursor-pointer list-none items-start gap-2 rounded-md text-sm font-medium text-pretty text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-coarse:min-h-11 pointer-coarse:items-center [&::-webkit-details-marker]:hidden"
      >
        <Icon name="chevron-right" className="mt-0.5 text-muted-foreground transition-transform group-open/disclosure:rotate-90 motion-reduce:transition-none pointer-coarse:mt-0" />
        <span className="min-w-0">
          {summary}
          {count && <span className="font-normal text-muted-foreground"> {count}</span>}
        </span>
      </summary>
      <div className="mt-3 min-w-0">{children}</div>
    </details>
  )
}
