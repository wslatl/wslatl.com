'use client'

import { useId, useMemo, useRef, useState } from 'react'
import { cn } from '../../../lib/cn'
import { useAdminText } from '../../components/admin-text'
import { Button } from '../button'
import { Disclosure } from '../disclosure'
import { InlineResultSlot, useInlineResult } from '../inline-result'
import { type } from '../type'
import { foldLines, mergeText, type Decision, type DiffLine } from './diff'
import { UnifiedTable } from './diff-rows'

export type DiffResolveProps = {
  title: string
  lines: readonly DiffLine[]
  /** Which side is the owner's. */
  mine: 'before' | 'after'
  labels: { before: string; after: string }
  /** The name of the field of the Form around it that the merged text goes into. */
  into?: string
  /** For a client parent: the merged text, once every change is decided. */
  onResolve?: (text: string) => void
  endsWithNewline: boolean
  lang?: string
  className?: string
}

type Part = { kind: 'same'; lines: DiffLine[] } | { kind: 'fold'; lines: DiffLine[] } | { kind: 'change'; change: number; lines: DiffLine[] }

/** A field's value written as a person types it, so the Form around it counts the change. */
function fill(field: HTMLInputElement | HTMLTextAreaElement, value: string) {
  const proto = field instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
  Object.getOwnPropertyDescriptor(proto, 'value')?.set?.call(field, value)
  field.dispatchEvent(new Event('input', { bubbles: true }))
  field.dispatchEvent(new Event('change', { bubbles: true }))
}

/**
 * A diff to decide (the admin UI spec, 4.50, resolve mode): the knowledge
 * base's text restored onto an older version, or a guide changed on GitHub
 * after it was opened. Each change has its choice, "Keep mine", "Take
 * theirs" or "Keep both", in a fieldset named by where it is; a line above
 * counts what is left ("2 of 3 changes decided"); and "Use this text"
 * stays inactive, with that reason, until every change is decided. It hands
 * the merged text to the editor's field, which then saves as usual against
 * the newer version. Nothing is saved by the DiffView itself.
 */
export function DiffResolve({ title, lines, mine, labels, into, onResolve, endsWithNewline, lang, className }: DiffResolveProps) {
  const { t } = useAdminText()
  const made = useId().replace(/[^\w-]/g, '')
  const holder = useRef<HTMLElement>(null)
  const result = useInlineResult()
  const [decisions, setDecisions] = useState<Record<number, Decision>>({})

  const parts = useMemo(() => {
    const out: Part[] = []
    for (const item of foldLines(lines, 3)) {
      if (item.kind === 'fold') {
        out.push({ kind: 'fold', lines: item.lines })
        continue
      }
      const line = item.line
      const last = out.at(-1)
      if (line.kind === 'same') {
        if (last?.kind === 'same') last.lines.push(line)
        else out.push({ kind: 'same', lines: [line] })
      } else if (last?.kind === 'change' && last.change === line.change) last.lines.push(line)
      else out.push({ kind: 'change', change: line.change ?? 0, lines: [line] })
    }
    return out
  }, [lines])
  const changes = parts.filter((part) => part.kind === 'change').length
  const done = parts.filter((part) => part.kind === 'change' && decisions[part.change]).length
  const all = done === changes

  const use = () => {
    if (!all) return
    const text = mergeText(lines, decisions, mine, endsWithNewline)
    onResolve?.(text)
    if (into) {
      const scope: ParentNode = holder.current?.closest('form') ?? document
      const field = scope.querySelector(`[name="${CSS.escape(into)}"]`)
      if (field instanceof HTMLTextAreaElement || field instanceof HTMLInputElement) fill(field, text)
    }
    result.show({ tone: 'success', message: t('ui.diff.used'), lasts: 'until-next' })
  }

  const choices: { value: Decision; label: string }[] = [
    { value: 'mine', label: t('ui.diff.keepMine') },
    { value: 'theirs', label: t('ui.diff.takeTheirs') },
    { value: 'both', label: t('ui.diff.keepBoth') },
  ]
  return (
    <section ref={holder} aria-label={title} data-diff="" data-mode="resolve" className={cn('@container/diff flex min-w-0 flex-col gap-3', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an explicit status role is announced more reliably across screen readers than <output>'s implicit one */}
        <p role="status" className="text-sm font-medium tabular-nums">
          {t('ui.diff.decided', { done, total: changes })}
        </p>
        <p className="text-xs text-muted-foreground">
          {t('ui.diff.sides', { mine: mine === 'before' ? labels.before : labels.after, theirs: mine === 'before' ? labels.after : labels.before })}
        </p>
      </div>
      <div data-wrap="" className="admin-diff flex flex-col gap-3">
        {parts.map((part, at) => {
          if (part.kind === 'same') return <UnifiedTable key={at} lines={part.lines} title={title} context={Number.MAX_SAFE_INTEGER} t={t} lang={lang} className="rounded-md border bg-background" />
          if (part.kind === 'fold')
            return (
              <Disclosure key={at} summary={t('ui.diff.unchanged', { count: part.lines.length })} tone="quiet" className="px-2">
                <UnifiedTable lines={part.lines} title={title} context={Number.MAX_SAFE_INTEGER} t={t} lang={lang} className="rounded-md border bg-background" />
              </Disclosure>
            )
          const first = part.lines[0]
          const line = (mine === 'before' ? first.before : first.after) ?? first.before ?? first.after ?? 1
          const legend = t('ui.diff.changeAt', { line })
          return (
            <fieldset key={at} className="flex flex-col gap-2 rounded-md border p-3">
              <legend className={cn(type.subheading, 'px-1')}>{legend}</legend>
              <div className="flex flex-wrap gap-x-4 gap-y-2">
                {choices.map((choice) => (
                  <label key={choice.value} className="inline-flex min-h-6 cursor-pointer items-center gap-2 text-sm pointer-coarse:min-h-11">
                    <input
                      type="radio"
                      name={`${made}-change-${part.change}`}
                      value={choice.value}
                      checked={decisions[part.change] === choice.value}
                      onChange={() => setDecisions((was) => ({ ...was, [part.change]: choice.value }))}
                      className="size-4 accent-primary"
                    />
                    {choice.label}
                  </label>
                ))}
              </div>
              <UnifiedTable lines={part.lines} title={legend} context={Number.MAX_SAFE_INTEGER} t={t} lang={lang} className="rounded-md border bg-background" />
            </fieldset>
          )
        })}
      </div>
      <div className="flex flex-col items-start gap-2">
        <Button variant="primary" icon="check" disabledReason={all ? undefined : t('ui.diff.decideAll')} onClick={use}>
          {t('ui.diff.use')}
        </Button>
        <InlineResultSlot id={`${made}-result`} result={result.result} />
      </div>
    </section>
  )
}
