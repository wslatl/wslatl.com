import { cn } from '../../../lib/cn'
import type { IconName } from '../../icons'
import { contentText } from '../../server/page-language'
import type { ActionDescriptor, Separator } from '../action/types'
import { clockTime } from '../format'
import { Icon } from '../icon'
import { Menu } from '../menu'
import { RelativeTime } from '../relative-time'
import { isTone, tones, type Tone } from '../tone'
import { StepsView, type Step } from './steps-view'

export type { Step } from './steps-view'

export type TimelineItem = {
  id: string
  /** When it happened, as an ISO time in UTC. A record's time is its content, so it is shown in full. */
  at: string
  title: React.ReactNode
  body?: React.ReactNode
  /** Staff-written text keeps its own language. */
  bodyLang?: string
  /** Who did it: "owner@wslatl.com", or the shared password and its address. */
  actor?: string
  tone?: Tone
  /** In place of the dot, in the tone: a 20px icon. */
  icon?: IconName
  /** A state ("Monitoring") or chips (the services it names). */
  badges?: React.ReactNode
  /** "Edit update", "Delete update", in a Menu at the item's right. */
  actions?: (ActionDescriptor | Separator)[]
}

export type TimelineProps = {
  items: TimelineItem[]
  /** newest-first (the default) or oldest-first. */
  order?: 'newest-first' | 'oldest-first'
  density?: 'comfortable' | 'compact'
  /** What it says with no items: "No attempts yet." */
  empty?: string
  /** The list's name: "Attempts". */
  label: string
  className?: string
}

/** An item's moment, as a number to sort by; one that is not a time sorts as the earliest. */
function timeOf(item: TimelineItem): number {
  const value = new Date(item.at).getTime()
  return Number.isNaN(value) ? 0 : value
}

/**
 * Records in time (the admin UI spec, 4.33): incident updates, delivery
 * attempts, settings history, a recipient's opt-outs. An ol: each item a
 * dot (or an icon in its tone) on a 1px rail, its title, its badges, its
 * time in full in CT, who did it, and its body in Secondary. The items are
 * records the server holds, so after a reload it is the same Timeline. An
 * item with actions has a Menu at its right, named by its time. From a
 * 560px container the time sits on the title's line, under it below that.
 * Rendered on the server.
 */
export function Timeline({ items, order = 'newest-first', density = 'comfortable', empty, label, className }: TimelineProps) {
  const { t, locale } = contentText()
  if (items.length === 0) return empty ? <p className="text-sm text-muted-foreground">{empty}</p> : null
  const sorted = items.toSorted((a, b) => (order === 'newest-first' ? timeOf(b) - timeOf(a) : timeOf(a) - timeOf(b)))
  return (
    <div className={cn('@container/timeline', className)}>
      <ol aria-label={label} className="flex flex-col">
        {sorted.map((item, index) => {
          const tone = isTone(item.tone) ? item.tone : 'neutral'
          const last = index === sorted.length - 1
          const at = new Date(item.at)
          return (
            <li key={item.id} className={cn('relative grid grid-cols-[1.25rem_minmax(0,1fr)] gap-x-3', !last && (density === 'compact' ? 'pb-3' : 'pb-5'))}>
              {!last && <span aria-hidden="true" className="absolute top-6 bottom-0 left-2.5 w-px -translate-x-1/2 bg-border" />}
              <span aria-hidden="true" className="relative z-[1] flex size-5 items-center justify-center bg-card">
                {item.icon ? <Icon name={item.icon} className={cn('size-5', tones[tone].text)} /> : <span className={cn('size-2.5 rounded-full', tone === 'neutral' ? 'bg-input' : tones[tone].dot)} />}
              </span>
              <div className="min-w-0">
                <div className="flex items-start gap-2">
                  <div className="flex min-w-0 flex-1 flex-col gap-0.5 @min-[35rem]/timeline:flex-row @min-[35rem]/timeline:items-baseline @min-[35rem]/timeline:justify-between @min-[35rem]/timeline:gap-4">
                    <div className="flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1">
                      <p className="text-sm font-medium text-pretty break-words text-foreground">{item.title}</p>
                      {item.badges}
                    </div>
                    <p className="shrink-0 text-xs text-subtle-foreground tabular-nums">
                      <RelativeTime value={item.at} form="long" />
                      {item.actor && <span className="wrap-anywhere">, {t('ui.timeline.by', { actor: item.actor })}</span>}
                    </p>
                  </div>
                  {item.actions && item.actions.length > 0 && (
                    <Menu
                      trigger={{ label: Number.isNaN(at.getTime()) ? t('ui.moreActions') : t('ui.timeline.actionsFor', { time: clockTime(at, locale) }) }}
                      items={item.actions}
                      className="-mt-1 shrink-0"
                    />
                  )}
                </div>
                {item.body !== undefined && item.body !== null && (
                  <div lang={item.bodyLang} className="mt-1 text-sm text-pretty break-words text-muted-foreground">
                    {item.body}
                  </div>
                )}
              </div>
            </li>
          )
        })}
      </ol>
    </div>
  )
}

/**
 * The steps of a piece of work (4.33): an update, the knowledge base's
 * publish, an import. Rendered on the server; a JobPanel draws the same
 * as it runs.
 */
export function Steps({ label, steps, className }: { label: string; steps: Step[]; className?: string }) {
  const { t } = contentText()
  return <StepsView label={label} steps={steps} t={t} className={className} />
}
