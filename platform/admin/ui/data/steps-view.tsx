import { cn } from '../../../lib/cn'
import type { IconName } from '../../icons'
import type { AdminText } from '../../text'
import { Icon } from '../icon'

/** One step of a piece of work: an update's Download, a publish's Build. */
export type Step = { id: string; label: string; detail?: string; state: 'pending' | 'running' | 'done' | 'failed' | 'skipped' }

const looks: Record<Step['state'], { icon: IconName; text: string; spin?: boolean }> = {
  pending: { icon: 'circle-dashed', text: 'text-muted-foreground' },
  running: { icon: 'loader-circle', text: 'text-link', spin: true },
  done: { icon: 'circle-check', text: 'text-success' },
  failed: { icon: 'circle-x', text: 'text-danger' },
  skipped: { icon: 'circle-dashed', text: 'text-subtle-foreground' },
}

/**
 * The steps of a job (the admin UI spec, 4.33): an ol named by its label,
 * each step's state as an icon and a word in its tone, never colour alone,
 * and the running step aria-current="step". On a phone the word sits under
 * the label. The words come in with t, so a job's island draws the same.
 */
export function StepsView({ label, steps, t, className }: { label: string; steps: readonly Step[]; t: AdminText; className?: string }) {
  return (
    <ol aria-label={label} className={cn('@container/steps divide-y overflow-hidden rounded-md border bg-background', className)}>
      {steps.map((step) => {
        const look = looks[step.state] ?? looks.pending
        return (
          <li key={step.id} aria-current={step.state === 'running' ? 'step' : undefined} className={cn('flex items-start gap-3 px-4 py-3', step.state === 'running' && 'bg-link/5')}>
            <Icon name={look.icon} className={cn('mt-0.5 size-5', look.text, look.spin && 'animate-spin motion-reduce:animate-none')} />
            <span className="min-w-0 flex-1">
              <span className="block text-sm font-medium text-pretty">{step.label}</span>
              {step.detail && <span className="block text-xs text-pretty text-muted-foreground">{step.detail}</span>}
              <span className={cn('mt-0.5 block text-xs font-semibold @min-[30rem]/steps:hidden', look.text)}>{t(`ui.steps.${step.state}`)}</span>
            </span>
            <span className={cn('hidden shrink-0 text-xs font-semibold @min-[30rem]/steps:block', look.text)}>{t(`ui.steps.${step.state}`)}</span>
          </li>
        )
      })}
    </ol>
  )
}
