import { cn } from '../../lib/cn'
import { Icon } from './icon'
import { tones, type AlertTone } from './tone'

export type AlertBoxProps = {
  tone: AlertTone
  title?: string
  children?: React.ReactNode
  actions?: React.ReactNode
  variant?: 'inline' | 'banner'
  busy?: boolean
  live?: 'off' | 'polite' | 'assertive'
  /** The tone as a word, for screen readers, before the title: "Warning:". In the language of the words around it. */
  prefix: string
  /** Room at the end for a Dismiss button laid over it. */
  dismissRoom?: boolean
  /** -1 when focus moves to it after a failed action, so a keyboard starts there. */
  tabIndex?: -1
  id?: string
  className?: string
}

/**
 * The look of InlineAlert (the admin UI spec, 4.27), with no hooks and
 * nothing of the server's, so the server's InlineAlert and the form's
 * islands draw one and the same box: the icon and title in the tone's
 * colour, the text in the page's own, the tone at 8% behind it.
 */
export function AlertBox({ tone, title, children, actions, variant = 'inline', busy = false, live = 'off', prefix, dismissRoom = false, tabIndex, id, className }: AlertBoxProps) {
  const look = tones[tone] ?? tones.info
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
      <Icon name={busy ? 'loader-circle' : look.icon} className={cn('mt-0.5', look.text, busy && 'animate-spin')} />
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
