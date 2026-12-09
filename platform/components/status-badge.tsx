import { CircleCheck, CircleDashed, CircleX, Info, Lock, TriangleAlert, type LucideIcon } from 'lucide-react'
import { cn } from '../lib/cn'

/**
 * `neutral` is a state with nothing to say yet, such as a location with no
 * live data: grey, with a dashed circle, never a colour that reads as good
 * or bad. Its usual word is `platform.status.noData` in the app's messages.
 *
 * `locked` is a state that cannot be changed, such as a setting that is always
 * on: the same grey, with a padlock, so it does not read as "no data". Its
 * usual word is `platform.status.locked` ("Always on").
 */
export type StatusTone = 'success' | 'warning' | 'danger' | 'info' | 'neutral' | 'locked'

const tones = {
  success: { classes: 'border-success/40 bg-success/10 text-success', Icon: CircleCheck },
  warning: { classes: 'border-warning/40 bg-warning/10 text-warning', Icon: TriangleAlert },
  danger: { classes: 'border-danger/40 bg-danger/10 text-danger', Icon: CircleX },
  info: { classes: 'border-info/40 bg-info/10 text-info', Icon: Info },
  neutral: { classes: 'border-input bg-muted/40 text-muted-foreground', Icon: CircleDashed },
  locked: { classes: 'border-input bg-muted/40 text-muted-foreground', Icon: Lock },
} as const

export interface StatusBadgeProps {
  tone: StatusTone
  /** The state in words, for example "Operational". A state is never shown in colour alone. */
  children: React.ReactNode
  /** Another icon than the tone's own, for a set of states that tells them apart by shape, as the admin's do. */
  icon?: LucideIcon
  /** md is a step larger, for a card whose point is its status. */
  size?: 'sm' | 'md'
  className?: string
}

/**
 * A status in a rounded badge: a colour, an icon and always a word. The
 * one badge for public pages and the admin alike; inside the admin its
 * colours are the admin's, through the same classes.
 */
export function StatusBadge({ tone, children, icon, size = 'sm', className }: StatusBadgeProps) {
  const { classes, Icon: ToneIcon } = tones[tone]
  const Icon = icon ?? ToneIcon

  return (
    <span
      data-tone={tone}
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border',
        size === 'md' ? 'px-2.5 py-1 text-[13px]/[18px]' : 'px-2.5 py-0.5 text-xs',
        'font-medium',
        classes,
        className,
      )}
    >
      <Icon aria-hidden="true" className={size === 'md' ? 'size-4 shrink-0' : 'size-3.5'} />
      {children}
    </span>
  )
}
