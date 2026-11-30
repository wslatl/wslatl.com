'use client'

import { useEffect, useId, useMemo, useState } from 'react'
import { cn } from '../../../lib/cn'
import { useAdminText } from '../../components/admin-text'
import { ActionButton } from '../action/action-button'
import type { ActionDescriptor, PostAction } from '../action/types'
import { AlertBox } from '../alert-box'
import { StatusBadge, type StatusSet } from '../badge'
import { Button } from '../button'
import { cardFrame } from '../control'
import { clockTime, formatDuration } from '../format'
import { getJson } from '../form/post'
import type { AdminRoute } from '../form/types'
import { Icon } from '../icon'
import { isTone, type Tone } from '../tone'
import { type } from '../type'
import { LogListView, type LogLine } from './log-view'
import { StepsView, type Step } from './steps-view'

/** One job as the server keeps it (the admin UI spec, 4.40): what a JobPanel draws, from the page and then from each poll. */
export type JobView = {
  id: string
  /** "update", "publish", "ava-draft", "import". */
  kind: string
  /** "Draft: Install Oxide and the first plugins". */
  title: string
  status: 'queued' | 'running' | 'done' | 'failed' | 'cancelled' | 'rolled-back'
  startedAt: string
  finishedAt?: string
  /** "about 2 minutes", in the admin's language. */
  expected?: string
  steps?: Step[]
  /** The last 200 lines. */
  log?: LogLine[]
  /** "en" for the updater's own lines. */
  logLang?: string
  /** "Open the draft". */
  result?: { tone: Tone; title: string; body?: string; actions?: ActionDescriptor[] }
  /** When the server forgets the result. */
  keptUntil?: string
  /** Who started it. */
  by: string
}

const statuses: readonly JobView['status'][] = ['queued', 'running', 'done', 'failed', 'cancelled', 'rolled-back']
const isRunning = (job: JobView | null) => job !== null && (job.status === 'queued' || job.status === 'running')

/** A job from a poll's answer, when it is one whole. */
function jobOf(value: unknown): JobView | null {
  if (value === null || typeof value !== 'object') return null
  const job = value as Record<string, unknown>
  if (typeof job.id !== 'string' || typeof job.title !== 'string' || typeof job.startedAt !== 'string' || !statuses.includes(job.status as JobView['status'])) return null
  return value as JobView
}

type Link = 'ok' | 'restarting' | 'signed-out'

/** What changed between two polls of one job, in words: each step that moved, then the result. */
function changesSaid(before: JobView, job: JobView, t: ReturnType<typeof useAdminText>['t']): string[] {
  const lines: string[] = []
  for (const step of job.steps ?? []) {
    const was = before.steps?.find((other) => other.id === step.id)
    if (was && was.state !== step.state) lines.push(t('ui.job.stepNow', { step: step.label, state: t(`ui.steps.${step.state}`) }))
  }
  if (isRunning(before) && !isRunning(job) && job.result) lines.push(job.result.title)
  return lines
}

/**
 * A job's moving parts: it polls its route every 2 seconds while the job
 * runs, never while the tab is hidden, and at once when it shows again;
 * ticks its elapsed time every second; and says each step's change and the
 * result politely, one line each. The status badge and the elapsed time
 * are not live, since they would speak every second. A 502 or no answer
 * means the site is restarting; a 401 stops it, with the reason.
 */
export function JobLive({ initial, pollRoute, cancel, start, label }: { initial: JobView | null; pollRoute: AdminRoute; cancel?: PostAction; start?: React.ReactNode; label: string }) {
  const { t, locale } = useAdminText()
  const made = useId().replace(/[^\w-]/g, '')
  const [job, setJob] = useState(initial)
  const [gone, setGone] = useState(false)
  const [link, setLink] = useState<Link>('ok')
  const [now, setNow] = useState(() => Date.now())
  const [said, setSaid] = useState('')
  // The page drawn again (after a refresh) hands a newer job: it is the one shown.
  const [given, setGiven] = useState(initial)
  if (given !== initial) {
    setGiven(initial)
    setJob(initial)
  }
  // Each step that changed, then the result, said once, as the job that changed is drawn.
  const [seen, setSeen] = useState(initial)
  if (seen !== job) {
    setSeen(job)
    const lines = job && seen && seen.id === job.id ? changesSaid(seen, job, t) : []
    if (lines.length > 0) setSaid(lines.join(' '))
  }

  const running = isRunning(job)

  // Every second while it runs: the elapsed time, and nothing spoken.
  useEffect(() => {
    if (!running) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [running])

  // Every 2 seconds while it runs, and never while the tab is hidden.
  const jobId = job?.id
  useEffect(() => {
    if (!running || link === 'signed-out' || jobId === undefined) return
    let stopped = false
    let timer: ReturnType<typeof setTimeout> | undefined
    const id = jobId
    const poll = async () => {
      if (stopped || document.visibilityState === 'hidden') return
      const separator = pollRoute.includes('?') ? '&' : '?'
      const { status, data } = await getJson(`${pollRoute}${separator}id=${encodeURIComponent(id)}`)
      if (stopped) return
      if (status === 401) {
        setLink('signed-out')
        return
      }
      if (status === 0 || status === 502 || status === 503 || status === 504) setLink('restarting')
      else if (status >= 200 && status < 300) {
        setLink('ok')
        const next = jobOf(data.job)
        if (next) setJob(next)
        else if (data.job === null) {
          setGone(true)
          setJob(null)
          return
        }
      }
      timer = setTimeout(poll, 2000)
    }
    const visible = () => {
      if (document.visibilityState === 'visible') {
        clearTimeout(timer)
        void poll()
      }
    }
    timer = setTimeout(poll, 2000)
    document.addEventListener('visibilitychange', visible)
    return () => {
      stopped = true
      clearTimeout(timer)
      document.removeEventListener('visibilitychange', visible)
    }
  }, [running, link, jobId, pollRoute])

  const set = useMemo<StatusSet>(
    () => ({
      queued: { tone: 'neutral', icon: 'clock', label: t('ui.job.status.queued') },
      running: { tone: 'info', icon: 'loader-circle', label: t('ui.job.status.running') },
      done: { tone: 'success', icon: 'circle-check', label: t('ui.job.status.done') },
      failed: { tone: 'danger', icon: 'circle-x', label: t('ui.job.status.failed') },
      cancelled: { tone: 'neutral', icon: 'circle-stop', label: t('ui.job.status.cancelled') },
      'rolled-back': { tone: 'warning', icon: 'rotate-ccw', label: t('ui.job.status.rolledBack') },
    }),
    [t],
  )

  const titleId = `${made}-title`
  const started = job ? new Date(job.startedAt).getTime() : Number.NaN
  const elapsed = running && !Number.isNaN(started) ? formatDuration(Math.max(0, (now - started) / 1000), locale) : null
  const kept = job?.keptUntil ? new Date(job.keptUntil) : null
  const keptOver = kept !== null && !Number.isNaN(kept.getTime()) && kept.getTime() <= now
  const failed = job?.status === 'failed' || job?.status === 'rolled-back'
  const result = job && !running && job.result && !keptOver ? job.result : null

  return (
    <section aria-labelledby={titleId} data-job={job?.id} className={cn(cardFrame, '@container/section flex flex-col gap-4 p-4 @min-[35rem]/section:p-6')}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <h2 id={titleId} className={type.sectionTitle}>
          {job?.title ?? label}
        </h2>
        {job && !keptOver && <StatusBadge status={job.status} set={set} />}
      </div>
      {running && job && (
        <div className="flex flex-col gap-2 text-sm">
          <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-muted-foreground tabular-nums">
            {elapsed && (
              <span className="inline-flex items-center gap-1.5">
                <Icon name="timer" />
                {t('ui.job.elapsed', { duration: elapsed })}
              </span>
            )}
            {job.expected && <span>{t('ui.job.expected', { duration: job.expected })}</span>}
          </p>
          <p className="text-pretty text-foreground">{t('ui.job.leave')}</p>
        </div>
      )}
      {link === 'restarting' && running && (
        <AlertBox tone="info" busy prefix={t('ui.tone.info')}>
          {t('ui.job.restarting')}
        </AlertBox>
      )}
      {link === 'signed-out' && (
        <AlertBox tone="warning" prefix={t('ui.tone.warning')}>
          {t('ui.job.sessionEnded')}
        </AlertBox>
      )}
      {running && cancel && (
        <div>
          <ActionButton action={{ ...cancel, icon: cancel.icon ?? 'circle-stop', tone: 'danger' }} variant="danger-secondary" size="sm" />
        </div>
      )}
      {job?.steps && job.steps.length > 0 && !keptOver && <StepsView label={t('ui.job.steps')} steps={job.steps} t={t} />}
      {result && (
        <AlertBox
          tone={isTone(result.tone) && result.tone !== 'neutral' ? result.tone : 'info'}
          prefix={t(`ui.tone.${isTone(result.tone) && result.tone !== 'neutral' ? result.tone : 'info'}`)}
          title={result.title}
          actions={
            result.actions && result.actions.length > 0 ? (
              <>
                {result.actions.map((action) =>
                  action.kind === 'post' ? (
                    <ActionButton key={action.label} action={action} size="sm" />
                  ) : (
                    <Button key={action.label} size="sm" icon={action.icon} href={action.href} external={action.external} disabledReason={action.disabledReason}>
                      {action.label}
                    </Button>
                  ),
                )}
              </>
            ) : undefined
          }
        >
          {result.body && <span lang={job?.logLang}>{result.body}</span>}
        </AlertBox>
      )}
      {job && !running && kept && !Number.isNaN(kept.getTime()) && !keptOver && <p className="text-xs text-subtle-foreground">{t('ui.job.keptUntil', { time: clockTime(kept, locale) })}</p>}
      {(keptOver || gone) && (
        <div className="flex flex-col items-start gap-3">
          <p className="text-sm text-pretty text-muted-foreground">{gone ? t('ui.job.goneRestart') : t('ui.job.gone')}</p>
          {start}
        </div>
      )}
      {job?.log && job.log.length > 0 && !keptOver && (
        <details open={running || failed || undefined} className="group/log min-w-0">
          <summary className="flex min-h-6 cursor-pointer list-none items-center gap-2 rounded-md text-sm font-medium focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-coarse:min-h-11 [&::-webkit-details-marker]:hidden">
            <Icon name="chevron-right" className="text-muted-foreground transition-transform group-open/log:rotate-90 motion-reduce:transition-none" />
            {t('ui.job.log')}
          </summary>
          <LogListView title={t('ui.job.log')} lines={job.log} lang={job.logLang} live={running} t={t} locale={locale} made={`${made}log`} className="mt-3" />
        </details>
      )}
      {!job && !gone && start}
      {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an explicit status role is announced more reliably across screen readers than <output>'s implicit one */}
      <p role="status" className="sr-only">
        {said}
      </p>
    </section>
  )
}
