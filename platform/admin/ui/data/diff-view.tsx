import { useId } from 'react'
import { cn } from '../../../lib/cn'
import { contentText } from '../../server/page-language'
import { Badge } from '../badge'
import { Icon } from '../icon'
import { diffLines, splitLines } from './diff'
import { DiffResolve } from './diff-resolve'
import { SplitTable, UnifiedTable } from './diff-rows'
import { WrapToggle } from './log-tools'

export type DiffViewProps = {
  /** "Changes to install-a-plugin.mdx": also the table's caption. */
  title: string
  /** null: a new file. */
  before: { label: string; text: string } | null
  /** null: a removed file. */
  after: { label: string; text: string } | null
  /** auto (the default): side by side from a 960px container. split: from a 640px one. unified: one column. A phone always gets one column. */
  layout?: 'auto' | 'unified' | 'split'
  /** Unchanged lines kept around a change: 3. */
  context?: number
  /** The text's own language. */
  lang?: string
  /** review (the default), or resolve: the owner decides each change, and the merged text goes back to the editor. */
  mode?: 'review' | 'resolve'
  /** resolve: which side is the owner's. after unless set. */
  mine?: 'before' | 'after'
  /** The whole diff elsewhere, for a file past the limit: "See it on GitHub". */
  moreHref?: string
  /** resolve: the name of the field of the Form around it that "Use this text" fills. */
  into?: string
  className?: string
}

/** The counts, "+12 -3", said in words: "12 lines added, 3 removed". */
export function DiffCounts({ added, removed, t }: { added: number; removed: number; t: ReturnType<typeof contentText>['t'] }) {
  return (
    <span className="inline-flex items-center gap-2 font-mono text-xs tabular-nums">
      <span aria-hidden="true" className="text-success">
        +{added}
      </span>
      <span aria-hidden="true" className="text-danger">
        -{removed}
      </span>
      <span className="sr-only">{t('ui.diff.counts', { added, removed })}</span>
    </span>
  )
}

/**
 * What changes, line by line (the admin UI spec, 4.50): the guides the
 * next release brings, a guide changed on GitHub after it was opened, text
 * restored from the browser onto an older version, a long setting's old
 * and new value. Worked out on the server by diffLines, with no package;
 * the browser gets markup only. Past 2,000 changed lines, or not text, it
 * says "Too large to show here." with the way to the whole diff. Unified,
 * or before and after side by side from a 960px container, and always one
 * column on a phone; long lines wrap, with Wrap lines to turn it off. In
 * resolve mode each change gets its choice and "Use this text" hands the
 * merged text back; nothing is saved by the DiffView itself.
 */
export function DiffView({ title, before, after, layout = 'auto', context = 3, lang, mode = 'review', mine = 'after', moreHref, into, className }: DiffViewProps) {
  const { t } = contentText()
  const made = `diff${useId().replace(/[^\w-]/g, '')}`
  const diff = diffLines(before?.text ?? '', after?.text ?? '')
  if (diff.tooLarge) {
    return (
      <div className={cn('flex flex-wrap items-center gap-x-3 gap-y-2 rounded-md border px-4 py-3 text-sm', className)}>
        <Icon name="git-compare" className="text-muted-foreground" />
        <p className="text-pretty">{t('ui.diff.tooLarge')}</p>
        {moreHref && (
          <a href={moreHref} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-medium text-link underline decoration-link/50 underline-offset-2 hover:decoration-current">
            {t('ui.diff.more')}
            <Icon name="arrow-up-right" className="size-3.5" />
            <span className="sr-only">{t('newTab')}</span>
          </a>
        )}
      </div>
    )
  }
  const owner = mine === 'before' ? before : after
  if (mode === 'resolve') {
    return (
      <DiffResolve
        title={title}
        lines={diff.lines}
        mine={mine}
        labels={{ before: before?.label ?? '', after: after?.label ?? '' }}
        into={into}
        endsWithNewline={owner === null ? true : /\r?\n$/.test(owner.text) || splitLines(owner.text).length === 0}
        lang={lang}
        className={className}
      />
    )
  }
  return (
    <section aria-label={title} data-diff="" data-layout={layout} className={cn('@container/diff flex min-w-0 flex-col gap-2', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
          {before && (
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="font-mono text-danger">
                -
              </span>
              <span lang={lang}>{before.label}</span>
            </span>
          )}
          {after && (
            <span className="inline-flex items-center gap-1.5">
              <span aria-hidden="true" className="font-mono text-success">
                +
              </span>
              <span lang={lang}>{after.label}</span>
            </span>
          )}
          <DiffCounts added={diff.added} removed={diff.removed} t={t} />
        </p>
        <WrapToggle target={made} defaultWrap />
      </div>
      {diff.changes === 0 ? (
        <p className="rounded-md border px-4 py-3 text-sm text-muted-foreground">{t('ui.diff.noChanges')}</p>
      ) : (
        <div id={made} data-wrap="" className="admin-diff overflow-x-auto rounded-md border bg-background">
          <UnifiedTable lines={diff.lines} title={title} context={context} t={t} lang={lang} />
          {layout !== 'unified' && <SplitTable lines={diff.lines} title={title} context={context} t={t} lang={lang} />}
        </div>
      )}
    </section>
  )
}

export type ChangedFile = {
  path: string
  status: 'added' | 'changed' | 'removed' | 'renamed'
  before: string | null
  after: string | null
  /** A renamed file's old path. */
  from?: string
  moreHref?: string
}

/** A path in its mono face, inside a sentence. */
const pathChip = (chunks: React.ReactNode) => <code className="font-mono">{chunks}</code>

/**
 * Several files' changes (4.50): each path in mono with "+12 -3" and its
 * status word, each a Disclosure holding its DiffView, all closed past
 * five files. On a phone the counts move under each path.
 */
export function ChangeList({ title, files, layout, context, lang, className }: { title: string; files: ChangedFile[]; layout?: DiffViewProps['layout']; context?: number; lang?: string; className?: string }) {
  const { t } = contentText()
  const tones = { added: 'success', changed: 'info', removed: 'danger', renamed: 'neutral' } as const
  return (
    <section aria-label={title} className={cn('flex flex-col gap-2', className)}>
      <ul className="flex flex-col gap-2">
        {files.map((file) => {
          const diff = diffLines(file.before ?? '', file.after ?? '')
          return (
            <li key={`${file.from ?? ''}${file.path}`}>
              <details open={files.length <= 5 || undefined} className="group/file rounded-md border">
                <summary className="flex min-h-11 cursor-pointer list-none flex-wrap items-center gap-x-3 gap-y-1 rounded-md px-3 py-2 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring [&::-webkit-details-marker]:hidden">
                  <Icon name="chevron-right" className="text-muted-foreground transition-transform group-open/file:rotate-90 motion-reduce:transition-none" />
                  <code translate="no" className="min-w-0 font-mono text-sm wrap-anywhere">
                    {file.path}
                  </code>
                  <Badge tone={tones[file.status]}>{t(`ui.diff.status.${file.status}`)}</Badge>
                  {!diff.tooLarge && <DiffCounts added={diff.added} removed={diff.removed} t={t} />}
                </summary>
                <div className="flex flex-col gap-2 border-t px-3 py-3">
                  {file.from && (
                    <p className="text-xs text-muted-foreground">
                      {t.rich('ui.diff.renamedFrom', { path: file.from, code: pathChip })}
                    </p>
                  )}
                  <DiffView
                    title={t('ui.diff.changesTo', { path: file.path })}
                    before={file.before === null ? null : { label: file.from ?? file.path, text: file.before }}
                    after={file.after === null ? null : { label: file.path, text: file.after }}
                    layout={layout}
                    context={context}
                    lang={lang}
                    moreHref={file.moreHref}
                  />
                </div>
              </details>
            </li>
          )
        })}
      </ul>
    </section>
  )
}
