'use client'

import { useEffect, useRef, useState } from 'react'
import { cn } from '../../lib/cn'
import { useAdminText } from '../components/admin-text'
import { Icon } from './icon'

type CopyState = 'idle' | 'copied' | 'failed'

/**
 * A small Copy button after a value: "Copy" to the eye, "Copy Host" to a
 * screen reader, which then hears "Copied" from a status message. The
 * button keeps its width while its word changes, so nothing beside it
 * moves. Where the browser will not copy (no clipboard, or a page not on
 * https), the value beside it is selected instead, to copy by hand.
 *
 * label puts other words on the button, which are then its name too
 * ("Copy all"). compact draws the icon alone in a 24px button, for a
 * value inside a sentence or a table cell, with the same name and status.
 */
export function CopyValue({ value, name, label, compact = false, className }: { value: string; name: string; label?: string; compact?: boolean; className?: string }) {
  const { t } = useAdminText()
  const [state, setState] = useState<CopyState>('idle')
  const button = useRef<HTMLButtonElement>(null)
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined)
  useEffect(() => () => clearTimeout(timer.current), [])

  async function copy() {
    clearTimeout(timer.current)
    try {
      await navigator.clipboard.writeText(value)
      setState('copied')
    } catch {
      // The value is the button's sibling's text: select it for the reader.
      const shown = button.current?.parentElement?.querySelector('[data-copy-value]')
      const selection = window.getSelection()
      if (shown && selection) {
        const range = document.createRange()
        range.selectNodeContents(shown)
        selection.removeAllRanges()
        selection.addRange(range)
      }
      setState('failed')
    }
    timer.current = setTimeout(() => setState('idle'), 2500)
  }

  const copied = state === 'copied'
  return (
    <>
      <button
        ref={button}
        type="button"
        onClick={copy}
        aria-label={label ? undefined : t('ui.copyNamed', { name })}
        className={cn(
          'inline-flex shrink-0 items-center rounded-md border border-input bg-field font-semibold text-foreground transition-control hover:border-muted-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring print:hidden',
          compact
            ? 'relative size-6 justify-center pointer-coarse:after:absolute pointer-coarse:after:size-11'
            : 'min-h-8 gap-1.5 px-2.5 text-[13px]/[18px] pointer-coarse:min-h-11',
          className,
        )}
      >
        <Icon name={copied ? 'check' : 'copy'} className={cn('size-3.5', copied && 'text-link')} />
        {!compact && (
          <span aria-hidden={label ? undefined : true} className="grid">
            <span className={cn('col-start-1 row-start-1', copied && 'invisible')}>{label ?? t('ui.copy')}</span>
            <span aria-hidden="true" className={cn('col-start-1 row-start-1', !copied && 'invisible')}>
              {t('ui.copied')}
            </span>
          </span>
        )}
      </button>
      {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an explicit status role is announced more reliably across screen readers than <output>'s implicit one */}
      <span role="status" className="sr-only">
        {state === 'copied' ? t('ui.copied') : state === 'failed' ? t('ui.copyFailed') : ''}
      </span>
    </>
  )
}
