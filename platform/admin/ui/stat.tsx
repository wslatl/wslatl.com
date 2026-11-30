import { Children, isValidElement } from 'react'
import Link from 'next/link'
import { cn } from '../../lib/cn'
import type { Locale } from '../../i18n/config'
import { contentText } from '../server/page-language'
import { adminLog } from '../server/request'
import { cardFrame } from './card'
import { formatBytes, formatDuration, formatNumber, formatPercent, formatSigned } from './format'
import { Icon } from './icon'
import { isTone, tones, type Tone } from './tone'

export type StatProps = {
  /** What the number counts: "Monitors down", "Mail sent today". */
  label: string
  /** The number. null means unknown, never 0: it says "No data", and why. */
  value: number | string | null
  /** number (the default); percent, given from 0 to 100; duration, in seconds; bytes. */
  format?: 'number' | 'percent' | 'duration' | 'bytes'
  /** A word after the number, smaller: "ms", "messages". */
  unit?: string
  /** What the number means, in words, with its tone's icon: "1 down". */
  status?: { tone: Tone; text: string }
  /** The change over a period: { value: 12, period: "since yesterday", better: "up" }. */
  delta?: { value: number; period: string; better: 'up' | 'down' }
  /** Recent values, oldest first, as a small line along the bottom. */
  trend?: number[]
  /** A sentence under it. */
  help?: string
  /** The list behind the number, already filtered, opened by the whole tile. */
  href?: string
  /** Why there is no number, with value null. */
  unknownReason?: string
  /** The number needs the owner: the tile's edge and its status take the tone. */
  attention?: 'warning' | 'danger'
}

/** The number as the page's language writes it. */
function shown(value: number | string, format: NonNullable<StatProps['format']>, locale: Locale): string {
  if (typeof value === 'string') return value
  if (!Number.isFinite(value)) return String(value)
  if (format === 'percent') return formatPercent(value, locale)
  if (format === 'duration') return formatDuration(value, locale)
  if (format === 'bytes') return formatBytes(value, locale)
  return formatNumber(value, locale)
}

/** A small line of recent values, 120 by 32, its last point marked. Hidden from screen readers: the words beside it say what it means. */
function Sparkline({ values }: { values: number[] }) {
  const points = values.filter((value) => Number.isFinite(value)).slice(-60)
  if (points.length < 2) return null
  const low = Math.min(...points)
  const high = Math.max(...points)
  const span = high - low || 1
  const at = points.map((value, index) => [Math.round((index / (points.length - 1)) * 116 * 10) / 10 + 2, Math.round((30 - ((value - low) / span) * 28) * 10) / 10] as const)
  const [lastX, lastY] = at[at.length - 1]
  return (
    <svg aria-hidden="true" viewBox="0 0 120 32" width="120" height="32" fill="none" className="mt-1 text-link">
      <polyline points={at.map(([x, y]) => `${x},${y}`).join(' ')} stroke="currentColor" strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={lastX} cy={lastY} r="2.5" fill="currentColor" />
    </svg>
  )
}

/**
 * A live number with its label and what it means (the admin UI spec, 4.5):
 * numbers big, labels small, and real numbers only. The number itself is
 * never coloured; a status in words carries the meaning. A tile with an
 * href opens the list behind its number: its label is its one link, named
 * "{label}: {value}, {status}" for screen readers, and it covers the tile.
 */
export function Stat({ label, value, format = 'number', unit, status, delta, trend, help, href, unknownReason, attention }: StatProps) {
  const { locale, t } = contentText()
  const known = value !== null && value !== undefined && value !== ''
  const number = known ? shown(value, format, locale) : null
  const withUnit = number === null ? t('ui.noData') : unit ? t('ui.stat.withUnit', { value: number, unit }) : number
  const statusTone = status && isTone(status.tone) ? status.tone : 'neutral'
  const name = status ? t('ui.stat.nameStatus', { label, value: withUnit, status: status.text }) : t('ui.stat.name', { label, value: withUnit })
  const direction = delta && delta.value !== 0 ? (delta.value > 0 ? 'up' : 'down') : null
  const linked = href !== undefined
  return (
    <div
      data-card-linked={linked ? '' : undefined}
      className={cn(
        'relative flex h-full flex-col gap-1 p-4',
        cardFrame,
        attention && tones[attention].edge,
        linked && 'card-interactive',
      )}
    >
      <p className="text-[13px]/[18px] font-medium text-muted-foreground">
        {linked ? (
          <Link href={href} data-card-link="" aria-label={name} className="hover:text-foreground">
            {label}
          </Link>
        ) : (
          label
        )}
      </p>
      {number !== null ? (
        <p className="flex flex-wrap items-baseline gap-x-1.5 text-foreground">
          <span className="text-3xl font-semibold tabular-nums">{number}</span>
          {unit && <span className="text-sm text-muted-foreground">{unit}</span>}
        </p>
      ) : (
        <div>
          <p className="text-base text-subtle-foreground">{t('ui.noData')}</p>
          {unknownReason && <p className="text-[13px]/[18px] text-pretty text-muted-foreground">{unknownReason}</p>}
        </div>
      )}
      {status && (
        <p className={cn('flex items-center gap-1.5 text-[13px]/[18px]', attention ? tones[attention].text : 'text-muted-foreground')}>
          <Icon name={tones[statusTone].icon} className={cn('size-3.5', attention ? undefined : tones[statusTone].text)} />
          <span>{status.text}</span>
        </p>
      )}
      {delta && (
        <p className="flex items-center gap-1 text-[13px]/[18px] text-muted-foreground tabular-nums">
          {direction && <Icon name={direction === 'up' ? 'arrow-up' : 'arrow-down'} className="size-3.5" />}
          <span>{t('ui.stat.delta', { change: formatSigned(delta.value, locale), period: delta.period })}</span>
          <span className="sr-only">, {direction === null ? t('ui.stat.same') : direction === delta.better ? t('ui.stat.better') : t('ui.stat.worse')}</span>
        </p>
      )}
      {help && <p className="text-[13px]/[18px] text-pretty text-muted-foreground">{help}</p>}
      {trend && <Sparkline values={trend} />}
    </div>
  )
}

/** The columns for one to four tiles, so a row never ends with a lone tile or an empty quarter. */
const columns = [
  '',
  'grid-cols-1',
  'grid-cols-1 @min-[30rem]/stats:grid-cols-2',
  'grid-cols-1 @min-[40rem]/stats:grid-cols-3',
  'grid-cols-1 @min-[30rem]/stats:grid-cols-2 @min-[60rem]/stats:grid-cols-4',
] as const

/** The most tiles a grid draws. */
export const statGridMost = 4

/**
 * Up to four Stats in a row, in as many columns as there are tiles and as
 * the grid's width allows: two tiles side by side from 480px, three from
 * 640px, four in two rows of two from 480px and in one row from 960px.
 * Given more than four, it draws the first four and the server log says
 * why. A list, so a screen reader hears how many there are.
 */
export function StatGrid({ children }: { children: React.ReactNode }) {
  const tiles = Children.toArray(children).filter(isValidElement)
  if (tiles.length > statGridMost) adminLog(`a StatGrid was given ${tiles.length} tiles, and draws the first ${statGridMost}: a row holds at most ${statGridMost}.`)
  const drawn = tiles.slice(0, statGridMost)
  if (drawn.length === 0) return null
  return (
    <div className="@container/stats">
      <ul className={cn('grid gap-4', columns[drawn.length])}>
        {drawn.map((tile) => (
          <li key={tile.key} className="min-w-0">
            {tile}
          </li>
        ))}
      </ul>
    </div>
  )
}
