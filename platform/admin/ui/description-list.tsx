import { cn } from '../../lib/cn'
import { contentText } from '../server/page-language'
import { CopyValue } from './copy-value'

export type DescriptionItem = {
  term: string
  /** The value. null (or nothing) shows "Not set", never an empty cell and never a dash. */
  value: React.ReactNode | null
  /** In the monospace face: a host, a port, a token's name, a version. */
  mono?: boolean
  /** The text a Copy button after the value copies. */
  copy?: string
  /** A sentence under the value. */
  help?: string
}

export type DescriptionListProps = {
  items: DescriptionItem[]
  /** rows: the term beside its value from a 560px list, above it under that. grid: each term above its value, in columns. */
  layout?: 'rows' | 'grid'
  /** For grid: two columns, or three where the list is wide enough. */
  columns?: 2 | 3
  className?: string
}

const isNotSet = (value: React.ReactNode | null | undefined) => value === null || value === undefined || value === '' || value === false

/**
 * Facts as terms and values (the admin UI spec, 4.6): a detail page's
 * details, a credential's host and port, an installed release. A <dl>,
 * each pair in a <div> with its <dt> and <dd>. Values wrap anywhere, so a
 * long host or token never runs off the card. Rendered on the server; only
 * Copy is a client island.
 */
export function DescriptionList({ items, layout = 'rows', columns = 2, className }: DescriptionListProps) {
  const { t } = contentText()
  const rows = layout === 'rows'
  return (
    <div className={cn('@container/list', className)}>
      <dl
        className={cn(
          rows ? 'flex flex-col gap-3' : 'grid grid-cols-1 gap-x-6 gap-y-4 @min-[30rem]/list:grid-cols-2',
          !rows && columns === 3 && '@min-[45rem]/list:grid-cols-3',
        )}
      >
        {items.map((item, index) => (
          <div key={`${index} ${item.term}`} className={rows ? 'grid gap-1 @min-[35rem]/list:grid-cols-[minmax(0,1fr)_minmax(0,2fr)] @min-[35rem]/list:gap-4' : 'flex min-w-0 flex-col gap-1'}>
            <dt className={rows ? 'text-sm text-muted-foreground' : 'text-xs font-medium text-muted-foreground'}>{item.term}</dt>
            <dd className="min-w-0 text-sm text-foreground">
              <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                {isNotSet(item.value) ? (
                  <span className="text-subtle-foreground">{t('ui.notSet')}</span>
                ) : (
                  <span data-copy-value="" className={cn('min-w-0 wrap-anywhere', item.mono && 'font-mono text-[0.9em]')}>
                    {item.value}
                  </span>
                )}
                {item.copy !== undefined && item.copy !== '' && <CopyValue value={item.copy} name={item.term} />}
              </span>
              {item.help && <span className="mt-0.5 block text-[13px]/[18px] text-pretty text-muted-foreground">{item.help}</span>}
            </dd>
          </div>
        ))}
      </dl>
    </div>
  )
}
