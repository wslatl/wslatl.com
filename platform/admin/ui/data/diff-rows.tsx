import { Fragment } from 'react'
import { cn } from '../../../lib/cn'
import type { AdminText } from '../../text'
import { Disclosure } from '../disclosure'
import { foldLines, splitRows, type DiffLine, type Segment, type SplitRow } from './diff'

/**
 * A diff's tables (the admin UI spec, 4.50), with their words handed in:
 * the server's review and the resolve island draw the same rows. Geist
 * Mono 12/20, line numbers in a Tertiary gutter; an added line on the
 * success tint with a "+", a removed one on the danger tint with a "-";
 * the changed words inside a line on the stronger tint and underlined, so
 * a change never rests on colour. Each changed row begins with "Added:" or
 * "Removed:" for screen readers. Unchanged runs fold into a Disclosure.
 */

const tint = { same: '', added: 'bg-success/12', removed: 'bg-danger/12' } as const
const strong = { added: 'bg-success/28 underline decoration-success underline-offset-2', removed: 'bg-danger/28 underline decoration-danger underline-offset-2' } as const
const gutter = 'w-12 border-r border-border/60 px-2 text-right align-top text-subtle-foreground tabular-nums select-none'
const textCell = 'px-2 align-top text-foreground whitespace-pre [[data-wrap]_&]:whitespace-pre-wrap [[data-wrap]_&]:wrap-anywhere'

/** A line's text: its changed words marked with ins or del, or the whole line. An empty line keeps its height. */
export function LineText({ line }: { line: DiffLine }) {
  if (line.text === '') return <>{' '}</>
  if (!line.words || line.kind === 'same') return <>{line.text}</>
  const Mark = line.kind === 'added' ? 'ins' : 'del'
  return (
    <>
      {line.words.map((segment: Segment, at) =>
        segment.changed ? (
          <Mark key={at} className={cn('rounded-md', strong[line.kind === 'added' ? 'added' : 'removed'])}>
            {segment.text}
          </Mark>
        ) : (
          <Fragment key={at}>{segment.text}</Fragment>
        ),
      )}
    </>
  )
}

const sign = (line: DiffLine) => (line.kind === 'added' ? '+' : line.kind === 'removed' ? '-' : '')

function UnifiedRow({ line, t, lang }: { line: DiffLine; t: AdminText; lang?: string }) {
  return (
    <tr data-kind={line.kind} className={tint[line.kind]}>
      <td data-col="before" className={gutter}>
        {line.before ?? ''}
      </td>
      <td data-col="after" className={gutter}>
        {line.after ?? ''}
      </td>
      <td data-col="number" className={gutter}>
        {line.after ?? line.before ?? ''}
      </td>
      <td aria-hidden="true" className="w-6 px-1 text-center align-top text-muted-foreground select-none">
        {sign(line)}
      </td>
      <td lang={lang} className={textCell}>
        {line.kind !== 'same' && <span className="sr-only">{line.kind === 'added' ? t('ui.diff.added') : t('ui.diff.removed')} </span>}
        <LineText line={line} />
      </td>
    </tr>
  )
}

/** The whole diff in one column, removed lines above added ones. On a phone, one line-number column. */
export function UnifiedTable({ lines, title, context, t, lang, className }: { lines: readonly DiffLine[]; title: string; context: number; t: AdminText; lang?: string; className?: string }) {
  return (
    <table className={cn('admin-diff-table admin-diff-unified w-full table-fixed border-collapse font-mono text-xs leading-5', className)}>
      <caption className="sr-only">{title}</caption>
      {/* The widths come from here, not from the first row, which is a note spanning the table when the diff begins with a fold. */}
      <colgroup>
        <col data-col="before" className="w-12" />
        <col data-col="after" className="w-12" />
        <col data-col="number" className="w-12" />
        <col className="w-6" />
        <col className="w-full" />
      </colgroup>
      <thead className="sr-only">
        <tr>
          <th scope="col" data-col="before">
            {t('ui.diff.lineBefore')}
          </th>
          <th scope="col" data-col="after">
            {t('ui.diff.lineAfter')}
          </th>
          <th scope="col" data-col="number">
            {t('ui.diff.line')}
          </th>
          <th scope="col">{t('ui.diff.change')}</th>
          <th scope="col">{t('ui.diff.text')}</th>
        </tr>
      </thead>
      <tbody>
        {foldLines(lines, context).map((item, at) =>
          item.kind === 'line' ? (
            <UnifiedRow key={`${item.line.before}-${item.line.after}-${at}`} line={item.line} t={t} lang={lang} />
          ) : (
            <tr key={`fold-${at}`}>
              {/* oxlint-disable-next-line jsx-a11y/control-has-associated-label -- the cell holds a Disclosure, whose summary is its words */}
              <td colSpan={5} className="border-y border-border/60 bg-muted/40 p-0 font-sans">
                <Disclosure summary={t('ui.diff.unchanged', { count: item.lines.length })} tone="quiet" className="[&>summary]:px-2 [&>summary]:py-1">
                  <table className="admin-diff-table admin-diff-unified w-full table-fixed border-collapse font-mono text-xs leading-5">
                    <tbody>
                      {item.lines.map((line) => (
                        <UnifiedRow key={`${line.before}-${line.after}`} line={line} t={t} lang={lang} />
                      ))}
                    </tbody>
                  </table>
                </Disclosure>
              </td>
            </tr>
          ),
        )}
      </tbody>
    </table>
  )
}

function SplitCells({ line, side, t, lang }: { line: DiffLine | null; side: 'before' | 'after'; t: AdminText; lang?: string }) {
  if (!line) {
    return (
      <>
        {/* No line on this side: nothing to read, so nothing for a screen reader either. */}
        <td aria-hidden="true" className={cn(gutter, 'bg-muted/40')} />
        <td aria-hidden="true" className="bg-muted/40" />
        <td aria-hidden="true" className={cn(textCell, 'bg-muted/40', side === 'before' && 'border-r border-border/60')} />
      </>
    )
  }
  return (
    <>
      <td className={cn(gutter, tint[line.kind])}>{side === 'before' ? line.before : line.after}</td>
      <td aria-hidden="true" className={cn('w-6 px-1 text-center align-top text-muted-foreground select-none', tint[line.kind])}>
        {sign(line)}
      </td>
      <td lang={lang} className={cn(textCell, tint[line.kind], side === 'before' && 'border-r border-border/60')}>
        {line.kind !== 'same' && <span className="sr-only">{line.kind === 'added' ? t('ui.diff.added') : t('ui.diff.removed')} </span>}
        <LineText line={line} />
      </td>
    </>
  )
}

function SplitBody({ rows, t, lang }: { rows: readonly SplitRow[]; t: AdminText; lang?: string }) {
  return (
    <>
      {rows.map((row, at) => (
        <tr key={at}>
          <SplitCells line={row.before} side="before" t={t} lang={lang} />
          <SplitCells line={row.after} side="after" t={t} lang={lang} />
        </tr>
      ))}
    </>
  )
}

/** Before on the left and after on the right, a change's lines side by side. */
export function SplitTable({ lines, title, context, t, lang, className }: { lines: readonly DiffLine[]; title: string; context: number; t: AdminText; lang?: string; className?: string }) {
  // Folds first, from the lines as they read; then each stretch between them laid out side by side.
  const parts: ({ kind: 'rows'; rows: SplitRow[] } | { kind: 'fold'; rows: SplitRow[] })[] = []
  let run: DiffLine[] = []
  for (const item of foldLines(lines, context)) {
    if (item.kind === 'line') {
      run.push(item.line)
      continue
    }
    if (run.length > 0) parts.push({ kind: 'rows', rows: splitRows(run) })
    run = []
    parts.push({ kind: 'fold', rows: splitRows(item.lines) })
  }
  if (run.length > 0) parts.push({ kind: 'rows', rows: splitRows(run) })
  return (
    <table className={cn('admin-diff-table admin-diff-split w-full table-fixed border-collapse font-mono text-xs leading-5', className)}>
      <caption className="sr-only">{title}</caption>
      <colgroup>
        <col className="w-12" />
        <col className="w-6" />
        <col className="w-[calc(50%-4.5rem)]" />
        <col className="w-12" />
        <col className="w-6" />
        <col className="w-[calc(50%-4.5rem)]" />
      </colgroup>
      <thead className="sr-only">
        <tr>
          <th scope="col">{t('ui.diff.lineBefore')}</th>
          <th scope="col">{t('ui.diff.change')}</th>
          <th scope="col">{t('ui.diff.textBefore')}</th>
          <th scope="col">{t('ui.diff.lineAfter')}</th>
          <th scope="col">{t('ui.diff.change')}</th>
          <th scope="col">{t('ui.diff.textAfter')}</th>
        </tr>
      </thead>
      <tbody>
        {parts.map((part, at) =>
          part.kind === 'rows' ? (
            <SplitBody key={at} rows={part.rows} t={t} lang={lang} />
          ) : (
            <tr key={at}>
              {/* oxlint-disable-next-line jsx-a11y/control-has-associated-label -- the cell holds a Disclosure, whose summary is its words */}
              <td colSpan={6} className="border-y border-border/60 bg-muted/40 p-0 font-sans">
                <Disclosure summary={t('ui.diff.unchanged', { count: part.rows.length })} tone="quiet" className="[&>summary]:px-2 [&>summary]:py-1">
                  <table className="admin-diff-table w-full table-fixed border-collapse font-mono text-xs leading-5">
                    <tbody>
                      <SplitBody rows={part.rows} t={t} lang={lang} />
                    </tbody>
                  </table>
                </Disclosure>
              </td>
            </tr>
          ),
        )}
      </tbody>
    </table>
  )
}
