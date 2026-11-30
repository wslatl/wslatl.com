import { cn } from '../../lib/cn'
import { StatusBadge as SharedStatusBadge } from '../../components/status-badge'
import { isIconName, uiIcons, type IconName } from '../icons'
import { badgeText } from '../nav'
import { isTone, tones, type Tone } from './tone'

export type BadgeProps = {
  tone?: Tone
  /** soft: the tone at 12%. outline: an edge in the tone. dot: a small dot, for low emphasis. */
  variant?: 'soft' | 'outline' | 'dot'
  /** The word or two it says: "Draft", "Not set up". */
  children: string
  className?: string
}

/**
 * A small label in full corners (the admin UI spec, 4.26): 12/16, 500. Its
 * words are its meaning; the tone only adds colour to them. The transparent
 * edge of the soft and dot looks is what the system draws in Windows high
 * contrast.
 */
export function Badge({ tone = 'neutral', variant = 'soft', children, className }: BadgeProps) {
  const look = tones[isTone(tone) ? tone : 'neutral']
  return (
    <span
      className={cn(
        'inline-flex max-w-full items-center gap-1.5 rounded-full border border-transparent px-2 py-0.5 text-xs font-medium wrap-anywhere',
        variant === 'soft' && look.soft,
        variant === 'outline' && look.outline,
        variant === 'dot' && 'px-0 text-muted-foreground',
        className,
      )}
    >
      {variant === 'dot' && <span aria-hidden="true" className={cn('size-1.5 shrink-0 rounded-full', look.dot)} />}
      {children}
    </span>
  )
}

export type CountBadgeProps = {
  count: number
  /** attention: something needs the owner, in the danger tone. */
  tone?: 'neutral' | 'attention'
  /** What a screen reader hears instead of the number: "3 failed messages need attention". */
  label: string
  className?: string
}

/**
 * A count, such as the failed messages beside a page's name. The number is
 * for the eye and hidden from screen readers, which hear the sentence
 * instead. Nothing for 0; past 99 it says 99+.
 */
export function CountBadge({ count, tone = 'neutral', label, className }: CountBadgeProps) {
  const shown = badgeText(count)
  if (shown === null) return null
  return (
    <>
      <span
        aria-hidden="true"
        className={cn(
          'inline-flex min-w-5 shrink-0 items-center justify-center rounded-full border border-transparent px-1.5 text-xs font-semibold tabular-nums',
          tone === 'attention' ? tones.danger.soft : tones.neutral.soft,
          className,
        )}
      >
        {shown}
      </span>
      <span className="sr-only">{label}</span>
    </>
  )
}

/** A state an app defines once, with its words from its own messages: its tone, its icon and its label. */
export type StatusSet = Record<string, { tone: Tone; icon: IconName; label: string }>

export type StatusBadgeProps = {
  /** The state, as a key of the set: "up", "down", "paused". */
  status: string
  set: StatusSet
  /** md is a step larger, for a card whose point is its status. */
  size?: 'sm' | 'md'
  className?: string
}

/**
 * A state from an app's set, as the shared StatusBadge draws it: always an
 * icon, a word and its tone, so a state is never colour alone, and each
 * state can differ by shape. A state the set does not have is drawn as
 * itself in the neutral tone, so a new state in the data never breaks the
 * page, and nothing on the object's prototype counts as a state.
 */
export function StatusBadge({ status, set, size = 'sm', className }: StatusBadgeProps) {
  const entry = Object.hasOwn(set, status) ? set[status] : null
  const tone = entry && isTone(entry.tone) ? entry.tone : 'neutral'
  const icon = entry && isIconName(entry.icon) ? entry.icon : tones[tone].icon
  return (
    <SharedStatusBadge tone={tone} icon={uiIcons[icon]} size={size} className={className}>
      {entry?.label ?? status}
    </SharedStatusBadge>
  )
}
