'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { cn } from '../../lib/cn'
import { useAdminText } from '../components/admin-text'
import { Icon } from './icon'
import { tones } from './tone'

export type InlineResultTone = 'pending' | 'success' | 'info' | 'warning' | 'danger'

export type InlineResultValue = {
  tone: InlineResultTone
  /** The plain sentence: "Saved", "Sent to owner@wslatl.com at 4:02 PM CT.", "Could not pause API: the database is busy." */
  message: string
  /** The server's own words, in mono, on a line of their own after the sentence: "535 5.7.8 Authentication failed". */
  detail?: string
  /** The detail's language, when it is not the page's: "en" for a remote server's reply. */
  detailLang?: string
  /** brief: gone after 2 seconds (Saved, Copied). until-next: stays until the control is used again (a test, an error). Errors always stay. */
  lasts?: 'brief' | 'until-next'
  /** A line under it in Tertiary, such as "The values changed after this test." */
  note?: string
  /** A way on, after the sentence: "Sign in again", in a new tab so the work here stays. */
  link?: { label: string; href: string; external?: boolean }
}

export type InlineResultProps = InlineResultValue & { id?: string; className?: string }

const isUrgent = (tone: InlineResultTone) => tone === 'warning' || tone === 'danger'

/**
 * The result of an action, beside the control that caused it (the admin UI
 * spec, 4.46): the tone's icon (a spinner while pending) and its word for
 * screen readers, then the sentence, with the server's own words in mono
 * under it. A line, never a box, so it sits in a row, a toolbar or a card.
 *
 * On its own it is not announced, which suits a result the page already
 * knew when it was drawn. An island that acts shows its results through
 * InlineResultSlot instead, which says each one as it arrives.
 */
export function InlineResult({ tone, message, detail, detailLang, note, link, id, className }: InlineResultProps) {
  const { t } = useAdminText()
  const pending = tone === 'pending'
  const look = pending ? null : tones[tone]
  return (
    <div id={id} data-result={tone} className={cn('flex min-w-0 flex-col gap-0.5 text-sm', className)}>
      <p className="flex min-w-0 items-start gap-2">
        <Icon name={pending ? 'loader-circle' : (look?.icon ?? 'info')} className={cn('mt-0.5', pending ? 'animate-spin text-muted-foreground' : look?.text)} />
        <span className="min-w-0 text-pretty break-words text-foreground">
          {!pending && <span className="sr-only">{t(`ui.tone.${tone}`)} </span>}
          {message}
          {link && (
            <>
              {' '}
              <a
                href={link.href}
                {...(link.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}
                className="font-medium text-link underline decoration-link/50 underline-offset-2 hover:decoration-current"
              >
                {link.label}
                {link.external && <span className="sr-only">{t('newTab')}</span>}
              </a>
            </>
          )}
        </span>
      </p>
      {detail && (
        // A server's reply keeps its own lines (an SMTP transcript), and a long one still wraps.
        <p lang={detailLang} className="pl-6 font-mono text-xs leading-5 whitespace-pre-line text-muted-foreground wrap-anywhere">
          {detail}
        </p>
      )}
      {note && <p className="pl-6 text-[13px]/[18px] text-subtle-foreground">{note}</p>}
    </div>
  )
}

/**
 * Where an island shows its results: two live regions that are always in
 * the page, polite for pending, success and info, assertive for warning
 * and danger, so a screen reader says each result once as it arrives. Give
 * the control aria-describedby={id} while a result shows, so returning to
 * the control says it again. Empty, it takes no room.
 */
export function InlineResultSlot({ result, id, className }: { result: InlineResultValue | null; id: string; className?: string }) {
  // A brief result never goes while the pointer is on it: it is held until the pointer leaves, so it can be read to the end.
  const [hovered, setHovered] = useState(false)
  const [held, setHeld] = useState<InlineResultValue | null>(null)
  const [seen, setSeen] = useState(result)
  if (seen !== result) {
    // A new result: hold it if it is brief and the pointer is on it, else let go of any held. A result going away keeps what is held.
    setSeen(result)
    if (result !== null) setHeld(hovered && result.lasts === 'brief' ? result : null)
  }
  const shown = result ?? (hovered ? held : null)
  return (
    <div
      id={id}
      data-held={result === null && shown !== null ? '' : undefined}
      onPointerEnter={() => {
        setHovered(true)
        if (result?.lasts === 'brief') setHeld(result)
      }}
      onPointerLeave={() => {
        setHovered(false)
        setHeld(null)
      }}
      className={cn('min-w-0', className)}
    >
      {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an explicit status role is announced more reliably across screen readers than <output>'s implicit one */}
      <div role="status">{shown && !isUrgent(shown.tone) && <InlineResult {...shown} />}</div>
      <div role="alert">{shown && isUrgent(shown.tone) && <InlineResult {...shown} />}</div>
    </div>
  )
}

/**
 * A result tied to one control, for an island of the kit's or an app's own:
 * show() puts one up, clear() takes it away. A brief success goes by itself
 * after 2 seconds; an error never does, it stays until the next use.
 */
export function useInlineResult() {
  const [result, setResult] = useState<InlineResultValue | null>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])
  const show = useCallback((next: InlineResultValue) => {
    clearTimeout(timer.current)
    setResult(next)
    if (next.lasts === 'brief' && !isUrgent(next.tone) && next.tone !== 'pending') timer.current = setTimeout(() => setResult(null), 2000)
  }, [])
  const clear = useCallback(() => {
    clearTimeout(timer.current)
    setResult(null)
  }, [])
  return { result, show, clear }
}
