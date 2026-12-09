import { CircleAlert, CircleCheck, Info, LoaderCircle, TriangleAlert, type LucideIcon } from 'lucide-react'
import { cn } from '../lib/cn'

export type NoticeTone = 'info' | 'success' | 'warning' | 'danger'

/** Each tone's classes, written out whole so Tailwind finds them: the title's colour, the box's fill (the tone at 8%) and edge (at 40%), and its icon. */
const tones: Record<NoticeTone, { text: string; tint: string; Icon: LucideIcon }> = {
  info: { text: 'text-info', tint: 'border-info/40 bg-info/8', Icon: Info },
  success: { text: 'text-success', tint: 'border-success/40 bg-success/8', Icon: CircleCheck },
  warning: { text: 'text-warning', tint: 'border-warning/40 bg-warning/8', Icon: TriangleAlert },
  danger: { text: 'text-danger', tint: 'border-danger/40 bg-danger/8', Icon: CircleAlert },
}

export type NoticeProps = {
  tone: NoticeTone
  title?: string
  children?: React.ReactNode
  actions?: React.ReactNode
  variant?: 'inline' | 'banner'
  busy?: boolean
  live?: 'off' | 'polite' | 'assertive'
  /** The tone as a word, for screen readers, before the title: "Warning:". In the language of the words around it (`platform.notice.*` in the app's messages). */
  prefix: string
  /** Room at the end for a Dismiss button laid over it. */
  dismissRoom?: boolean
  /** -1 when focus moves to it after a failed action, so a keyboard starts there. */
  tabIndex?: -1
  id?: string
  className?: string
}

/**
 * A message in a box, for public pages and the admin alike (the admin's
 * InlineAlert and the form's islands draw this one box): the icon and title
 * in the tone's colour, the text in the page's own, the tone at 8% behind
 * it. It has no hooks and no script. A tone is never colour alone: the icon
 * differs by shape, and screen readers hear the tone as a word (`prefix`)
 * before the title. `live` makes it announce itself: polite for info and
 * success, assertive for warning and danger, off for a notice drawn with
 * the page.
 */
export function Notice({ tone, title, children, actions, variant = 'inline', busy = false, live = 'off', prefix, dismissRoom = false, tabIndex, id, className }: NoticeProps) {
  const look = tones[tone] ?? tones.info
  const Glyph = busy ? LoaderCircle : look.Icon
  const role = live === 'assertive' ? 'alert' : live === 'polite' ? 'status' : undefined
  const spoken = <span className="sr-only">{prefix} </span>
  return (
    <div
      id={id}
      role={role}
      tabIndex={tabIndex}
      data-tone={tone}
      className={cn(
        'flex gap-3 border px-4 py-3 text-sm',
        look.tint,
        variant === 'banner' ? 'rounded-2xl' : 'rounded-md',
        dismissRoom && 'pr-12',
        tabIndex === -1 && 'outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring',
        className,
      )}
    >
      <Glyph aria-hidden="true" className={cn('mt-0.5 size-4 shrink-0', look.text, busy && 'animate-spin')} />
      <div className="min-w-0 flex-1 break-words">
        {title ? (
          <p className={cn('font-semibold text-balance', look.text)}>
            {spoken}
            {title}
          </p>
        ) : (
          spoken
        )}
        {children && <div className={cn('text-foreground [&_code]:rounded-md [&_code]:bg-muted [&_code]:px-1.5 [&_code]:py-0.5 [&_code]:font-mono [&_code]:text-[0.9em]', title && 'mt-1')}>{children}</div>}
        {actions && <div className="mt-3 flex flex-wrap items-center gap-2 print:hidden">{actions}</div>}
      </div>
    </div>
  )
}
