'use client'

import { useId, useRef, useState } from 'react'
import { cn } from '../../lib/cn'
import { useAdminText } from '../components/admin-text'
import { Button } from './button'
import { cardFrame, controlBox, inlineLink, innerInput } from './control'
import { Box, boxInput } from './form/checkbox'
import { Icon } from './icon'
import { NewTabNote } from './new-tab-note'
import { altMax, altMin, altValid, isThumbnail, safeHref } from './review-rules'
import { tones } from './tone'

export type ReviewItem = {
  /** Keys the item; its full image address when left out. */
  id?: string
  title: string
  /** The page the image was found on. */
  pageUrl: string
  imageUrl: string
  /** A data: URL the server already fetched: the admin's CSP allows no remote image. Anything else is not drawn. */
  thumbnailUrl: string
  /** Its size in pixels. Left out when it is not known, and no size is shown. */
  width?: number
  height?: number
  host: string
}

/** What the page's request answered: ok with a line to show, or the server's reason. */
export type ReviewResult = { ok: true; message?: string } | { ok: false; reason: string }

export type ReviewQueueProps = {
  items: readonly ReviewItem[]
  /** Does the one request for one item. The queue does not know the route. */
  onApprove: (item: ReviewItem, decision: { alt: string }) => Promise<ReviewResult>
  /** The licence note under each image. A kit sentence by default. */
  licenceNote?: string
  className?: string
}

type Outcome = { state: 'pending' } | { state: 'approved'; message?: string } | { state: 'failed'; reason: string }

const idOf = (item: ReviewItem) => item.id ?? item.imageUrl

/**
 * Images waiting for a yes (the admin UI spec, 4.52), approved one at a time.
 * Each shows a preview (a plain img from a data: URL, never a remote one),
 * links to its source page and the full image, its size, host and a licence
 * note, then the alt text (3 to 140 characters) and "we may use this image".
 * Approve stays inactive until both are right, runs the page's callback, and
 * then the item shows the outcome. Skip only hides the item here; nothing
 * is sent. It has no height of its own, so it scrolls inside a Drawer.
 */
export function ReviewQueue({ items, onApprove, licenceNote, className }: ReviewQueueProps) {
  const { t } = useAdminText()
  const [skipped, setSkipped] = useState<ReadonlySet<string>>(new Set())
  const [outcomes, setOutcomes] = useState<Readonly<Record<string, Outcome>>>({})
  const busy = useRef(false)
  const region = useRef<HTMLDivElement>(null)
  const shown = items.filter((item) => !skipped.has(idOf(item)))
  const waiting = shown.filter((item) => outcomes[idOf(item)]?.state !== 'approved').length

  async function approve(item: ReviewItem, alt: string) {
    if (busy.current) return
    busy.current = true
    const id = idOf(item)
    setOutcomes((was) => ({ ...was, [id]: { state: 'pending' } }))
    let result: ReviewResult
    try {
      result = await onApprove(item, { alt: alt.trim() })
    } catch (error) {
      result = { ok: false, reason: error instanceof Error ? error.message : String(error) }
    }
    busy.current = false
    setOutcomes((was) => ({ ...was, [id]: result.ok ? { state: 'approved', message: result.message } : { state: 'failed', reason: result.reason } }))
  }

  function skip(item: ReviewItem) {
    setSkipped((was) => new Set(was).add(idOf(item)))
    // The button that was pressed is gone: keep the keyboard's place in the queue.
    region.current?.focus()
  }

  return (
    <div ref={region} tabIndex={-1} className={cn('flex min-w-0 flex-col gap-3 outline-none', className)}>
      {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an explicit status role is announced more reliably across screen readers than <output>'s implicit one */}
      <p role="status" className="text-sm text-muted-foreground tabular-nums">
        {shown.length === 0 ? t('ui.review.empty') : t('ui.review.progress', { waiting })}
      </p>
      <ul className="flex flex-col gap-3">
        {shown.map((item) => (
          <li key={idOf(item)}>
            <ReviewCard item={item} outcome={outcomes[idOf(item)]} locked={Object.values(outcomes).some((outcome) => outcome.state === 'pending')} licenceNote={licenceNote} onApprove={approve} onSkip={skip} />
          </li>
        ))}
      </ul>
    </div>
  )
}

function ReviewCard({
  item,
  outcome,
  locked,
  licenceNote,
  onApprove,
  onSkip,
}: {
  item: ReviewItem
  outcome: Outcome | undefined
  locked: boolean
  licenceNote?: string
  onApprove: (item: ReviewItem, alt: string) => void
  onSkip: (item: ReviewItem) => void
}) {
  const { t } = useAdminText()
  const made = useId()
  const [alt, setAlt] = useState('')
  const [allowed, setAllowed] = useState(false)
  const page = safeHref(item.pageUrl)
  const full = safeHref(item.imageUrl)

  if (outcome?.state === 'approved') {
    return (
      <div className={cn(cardFrame, 'flex min-w-0 items-start gap-2 p-3 text-sm')}>
        <Icon name={tones.success.icon} className={cn('mt-0.5', tones.success.text)} />
        <p className="min-w-0 text-pretty break-words">
          <span className="font-semibold">{item.title}</span> {t('ui.review.approved')}
          {outcome.message ? `. ${outcome.message}` : ''}
        </p>
      </div>
    )
  }

  const altOk = altValid(alt)
  const reason = !altOk ? t('ui.review.needAlt', { min: altMin, max: altMax }) : !allowed ? t('ui.review.needTick') : undefined
  const pending = outcome?.state === 'pending'
  const altId = `${made}-alt`
  return (
    <div className={cn(cardFrame, 'flex min-w-0 flex-col gap-3 p-3')}>
      <div className="flex min-w-0 flex-col gap-3 sm:flex-row">
        {isThumbnail(item.thumbnailUrl) ? (
          // oxlint-disable-next-line nextjs/no-img-element -- a plain img on purpose: the admin's CSP is img-src 'self' data:, and next/image would ask a remote address for it
          <img src={item.thumbnailUrl} alt={item.title} className="max-h-40 w-auto max-w-full self-start rounded-md bg-muted object-contain" />
        ) : (
          <div className="flex h-24 w-32 shrink-0 items-center justify-center rounded-md bg-muted px-2 text-center text-xs text-muted-foreground">{t('ui.review.noPreview')}</div>
        )}
        <div className="flex min-w-0 flex-1 flex-col gap-1 text-sm">
          <h4 className="font-semibold text-pretty break-words">{item.title}</h4>
          <p className="text-muted-foreground">
            {item.width && item.height ? `${t('ui.review.size', { width: item.width, height: item.height })}. ` : ''}
            {t('ui.review.host', { host: item.host })}
          </p>
          <p className={cn('text-[13px]/[18px]', tones.warning.text)}>{licenceNote ?? t('ui.review.licence')}</p>
          <p className="flex flex-wrap gap-x-4 gap-y-1">
            {page && <ExternalLink href={page} label={t('ui.review.source')} />}
            {full && <ExternalLink href={full} label={t('ui.review.full')} />}
          </p>
        </div>
      </div>
      <div className="flex min-w-0 flex-col gap-1">
        <label htmlFor={altId} className="text-sm font-medium">
          {t('ui.review.alt')}
        </label>
        <div className={controlBox({ invalid: alt !== '' && !altOk })}>
          <input id={altId} type="text" value={alt} disabled={pending} aria-describedby={`${altId}-count`} onChange={(event) => setAlt(event.target.value)} className={innerInput} />
        </div>
        <p id={`${altId}-count`} className="text-xs text-subtle-foreground tabular-nums">
          {t('ui.review.altCount', { count: alt.trim().length, max: altMax })}
        </p>
      </div>
      <label className="flex min-h-6 cursor-pointer items-start gap-2 text-sm pointer-coarse:min-h-11 pointer-coarse:items-center">
        <Box input={<input type="checkbox" checked={allowed} disabled={pending} onChange={(event) => setAllowed(event.target.checked)} className={boxInput(false)} />} />
        {t('ui.review.mayUse')}
      </label>
      {outcome?.state === 'failed' && (
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an explicit alert role is announced more reliably across screen readers
        <p role="alert" className="flex items-start gap-2 text-sm text-danger">
          <Icon name="circle-alert" className="mt-0.5" />
          <span className="min-w-0 break-words">{t('ui.review.notApproved', { reason: outcome.reason })}</span>
        </p>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="primary" size="sm" pending={pending} pendingLabel={t('ui.review.approving')} disabled={locked && !pending} disabledReason={reason} onClick={() => onApprove(item, alt)}>
          {t('ui.review.approve')}
        </Button>
        <Button variant="ghost" size="sm" disabled={pending} onClick={() => onSkip(item)}>
          {t('ui.review.skip')}
        </Button>
      </div>
    </div>
  )
}

function ExternalLink({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cn(inlineLink, 'inline-flex min-h-6 items-center pointer-coarse:min-h-11')}>
      {label}
      <NewTabNote />
    </a>
  )
}
