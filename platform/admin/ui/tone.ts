import type { IconName } from '../icons'

/**
 * The five tones a state can take. Colour always comes with a word and an
 * icon, so a state is never colour alone. Blue is for actions and links:
 * info takes the link blue, and neutral is grey.
 */
export type Tone = 'neutral' | 'info' | 'success' | 'warning' | 'danger'

/** The tones that say something is happening or wrong, as alerts take them. */
export type AlertTone = Exclude<Tone, 'neutral'>

/**
 * Each tone's classes, written out whole so Tailwind finds them:
 * - text: the tone's own text colour, for a title or a word.
 * - soft: a badge, the tone at 12% under the tone's text.
 * - outline: the tone's edge at 40% and its text.
 * - tint: an alert's fill, the tone at 8%, and its edge at 40%.
 * - edge: a card's edge in the tone, for a section or tile that needs the owner.
 * - dot: the tone as a fill, for a small dot.
 * - icon: the icon that goes with the tone, so a state differs by shape too.
 */
export const tones = {
  neutral: {
    text: 'text-muted-foreground',
    soft: 'bg-muted text-muted-foreground',
    outline: 'border-input text-muted-foreground',
    tint: 'border-input bg-muted',
    edge: 'border-input',
    dot: 'bg-subtle-foreground',
    icon: 'circle-dashed',
  },
  info: {
    text: 'text-info',
    soft: 'bg-info/12 text-info',
    outline: 'border-info/40 text-info',
    tint: 'border-info/40 bg-info/8',
    edge: 'border-info/40',
    dot: 'bg-info',
    icon: 'info',
  },
  success: {
    text: 'text-success',
    soft: 'bg-success/12 text-success',
    outline: 'border-success/40 text-success',
    tint: 'border-success/40 bg-success/8',
    edge: 'border-success/40',
    dot: 'bg-success',
    icon: 'circle-check',
  },
  warning: {
    text: 'text-warning',
    soft: 'bg-warning/12 text-warning',
    outline: 'border-warning/40 text-warning',
    tint: 'border-warning/40 bg-warning/8',
    edge: 'border-warning/40',
    dot: 'bg-warning',
    icon: 'triangle-alert',
  },
  danger: {
    text: 'text-danger',
    soft: 'bg-danger/12 text-danger',
    outline: 'border-danger/40 text-danger',
    tint: 'border-danger/40 bg-danger/8',
    edge: 'border-danger/40',
    dot: 'bg-danger',
    icon: 'circle-alert',
  },
} as const satisfies Record<Tone, { text: string; soft: string; outline: string; tint: string; edge: string; dot: string; icon: IconName }>

/** True for one of the five tones, so a tone that came from data falls back to neutral rather than to no classes. */
export function isTone(value: unknown): value is Tone {
  return typeof value === 'string' && Object.hasOwn(tones, value)
}
