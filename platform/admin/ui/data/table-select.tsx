'use client'

import { createTranslator } from 'next-intl'
import { useEffect, useId, useRef } from 'react'
import type { Locale } from '../../../i18n/config'
import { cn } from '../../../lib/cn'
import type { IconName } from '../../icons'
import { useAdminText } from '../../components/admin-text'
import { useActionRunner } from '../action/runner'
import type { ConfirmSpec, PostAction } from '../action/types'
import { Button } from '../button'
import { Box, boxInput } from '../form/checkbox'
import type { AdminRoute, Json } from '../form/types'
import { InlineResultSlot } from '../inline-result'
import { useTableFrame } from './table-frame'

/**
 * One bulk action of a table (the admin UI spec, 4.31). It posts the ticked
 * rows' keys as { ids }, or, once every row that matches is chosen, the
 * list's search and filters as { matching: { q, filters } }. Its confirm
 * names the count: its words may hold {count} as an ICU argument, as the
 * app's raw message has it ("Delete {count, plural, one {# monitor} other
 * {# monitors}}?"), which is filled in here.
 */
export type BulkAction = { label: string; route: AdminRoute; tone?: 'default' | 'danger'; confirm?: ConfirmSpec; icon?: IconName }

/** A row's checkbox, named for its row: "Select API". */
export function RowSelect({ rowKey, label, id }: { rowKey: string; label: string; id?: string }) {
  const frame = useTableFrame()
  const checked = Boolean(frame && (frame.allMatching || frame.selected.has(rowKey)))
  return (
    <span className="relative z-10 inline-flex items-center justify-center pointer-coarse:after:absolute pointer-coarse:after:top-1/2 pointer-coarse:after:left-1/2 pointer-coarse:after:size-11 pointer-coarse:after:-translate-1/2">
      <Box
        input={
          <input
            id={id}
            type="checkbox"
            aria-label={label}
            checked={checked}
            disabled={!frame}
            onChange={(event) => frame?.toggle(rowKey, event.currentTarget.checked)}
            className={boxInput(false)}
          />
        }
      />
    </span>
  )
}

/** The head's checkbox: every row of this page, mixed while some are ticked. */
export function SelectAll({ label }: { label: string }) {
  const frame = useTableFrame()
  const input = useRef<HTMLInputElement>(null)
  const keys = frame?.pageKeys ?? []
  const ticked = frame ? (frame.allMatching ? keys.length : keys.filter((key) => frame.selected.has(key)).length) : 0
  const all = keys.length > 0 && ticked === keys.length
  const some = ticked > 0 && !all
  useEffect(() => {
    if (input.current) input.current.indeterminate = some
  }, [some])
  return (
    <span className="relative z-10 inline-flex items-center justify-center pointer-coarse:after:absolute pointer-coarse:after:top-1/2 pointer-coarse:after:left-1/2 pointer-coarse:after:size-11 pointer-coarse:after:-translate-1/2">
      <Box
        input={
          <input
            ref={input}
            type="checkbox"
            aria-label={label}
            checked={all}
            disabled={!frame || keys.length === 0}
            onChange={(event) => frame?.setPage(event.currentTarget.checked)}
            className={boxInput(false)}
          />
        }
      />
    </span>
  )
}

/** A message's {count} filled in, as ICU says it in this language; text with no {count} stays as it is. */
function withCount(text: string, count: number, locale: Locale): string {
  if (!text.includes('{')) return text
  try {
    const say = createTranslator({ locale, messages: { text } as never, onError: () => {} }) as unknown as (key: string, values: Record<string, number>) => string
    return say('text', { count })
  } catch {
    return text
  }
}

function BulkButton({ action, count }: { action: BulkAction; count: number }) {
  const { locale } = useAdminText()
  const frame = useTableFrame()
  const made = useId()
  const danger = action.tone === 'danger'
  const confirm = action.confirm
    ? {
        ...action.confirm,
        title: withCount(action.confirm.title, count, locale),
        body: withCount(action.confirm.body, count, locale),
        confirmLabel: withCount(action.confirm.confirmLabel, count, locale),
        // Many at once: from ten rows, the count is typed to confirm (5.3).
        typeToConfirm: action.confirm.typeToConfirm ?? (danger && count >= 10 ? String(count) : undefined),
      }
    : undefined
  const post: PostAction = { kind: 'post', label: action.label, route: action.route, tone: action.tone, icon: action.icon, confirm, done: { refresh: true } }
  const runner = useActionRunner(post, {
    body: (): Record<string, Json> =>
      frame?.allMatching
        ? { matching: { q: frame.list.q, filters: Object.fromEntries(Object.entries(frame.list.filters).map(([key, values]) => [key, [...values]])) } }
        : { ids: [...(frame?.selected ?? [])] },
    onDone: () => frame?.clear(),
    forSelection: true,
  })
  return (
    <span className="inline-flex flex-col items-start gap-1">
      <Button
        size="sm"
        variant={danger ? 'danger-secondary' : 'secondary'}
        icon={action.icon}
        pending={runner.pending && !runner.open}
        aria-describedby={runner.result ? `${made}-result` : undefined}
        onClick={runner.start}
      >
        {action.label}
      </Button>
      <InlineResultSlot id={`${made}-result`} result={runner.result} />
      {runner.dialog}
    </span>
  )
}

/**
 * The bar that takes the toolbar's place while rows are ticked (4.31):
 * "3 selected", the bulk actions, destructive ones last, each through a
 * confirm that names the count, and Clear selection. Once a whole page is
 * ticked it offers every row that matches, when there are more. Ticked rows
 * take the selected tint; the rows' own actions wait meanwhile.
 */
export function BulkBar({ actions, allMatching = false }: { actions: readonly BulkAction[]; allMatching?: boolean }) {
  const { t } = useAdminText()
  const frame = useTableFrame()
  if (!frame || (frame.selected.size === 0 && !frame.allMatching)) return null
  const count = frame.allMatching ? (frame.total ?? frame.selected.size) : frame.selected.size
  const wholePage = frame.pageKeys.length > 0 && frame.pageKeys.every((key) => frame.selected.has(key))
  const more = allMatching && frame.total !== null && frame.total > frame.pageKeys.length
  // Destructive ones last, whatever order they came in.
  const ordered = [...actions.filter((action) => action.tone !== 'danger'), ...actions.filter((action) => action.tone === 'danger')]
  return (
    <section aria-label={t('ui.table.bulk')} data-bulk-bar="" className="flex flex-wrap items-center gap-x-3 gap-y-2 border-b bg-row-selected px-4 py-3">
      {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an explicit status role is announced more reliably across screen readers than <output>'s implicit one */}
      <p role="status" className="text-sm font-semibold tabular-nums">
        {frame.allMatching ? t('ui.allMatchingSelected', { count }) : t('ui.selected', { count })}
      </p>
      {more && wholePage && !frame.allMatching && (
        <Button variant="link" onClick={() => frame.setAllMatching(true)}>
          {t('ui.selectAllMatching', { count: frame.total ?? 0 })}
        </Button>
      )}
      <div className={cn('flex flex-wrap items-start gap-2')}>
        {ordered.map((action) => (
          <BulkButton key={`${action.route} ${action.label}`} action={action} count={count} />
        ))}
      </div>
      <Button variant="ghost" size="sm" icon="x" onClick={frame.clear} className="ml-auto">
        {t('ui.clearSelection')}
      </Button>
    </section>
  )
}
