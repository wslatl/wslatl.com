import { cn } from '../../../lib/cn'
import type { Locale } from '../../../i18n/config'
import type { AdminText } from '../../text'
import { logTime } from '../format'
import { LogTools } from './log-tools'

export type LogLine = { at?: string; level?: 'debug' | 'info' | 'warn' | 'error'; text: string }

export type LogListProps = {
  title: string
  lines: readonly LogLine[]
  /** "en" for a log in English alone on a page in another language: the updater's, a relay's. */
  lang?: string
  /** Lines keep arriving: the view stays on the newest unless the owner scrolled away. */
  live?: boolean
  /** md 320px (the default) or lg 560px. */
  height?: 'md' | 'lg'
  /** Long lines wrap from the start. Off, they scroll sideways until Wrap lines is pressed. */
  wrap?: boolean
  newestFirst?: boolean
  /** Names the log's well, for its tools. */
  id?: string
  className?: string
}

const heights = { md: 'max-h-80', lg: 'max-h-[35rem]' } as const
const levelText = { debug: 'text-subtle-foreground', info: 'text-info', warn: 'text-warning', error: 'text-danger' } as const

/**
 * The log's markup (the admin UI spec, 4.34), with its words handed in: a
 * well of mono lines, each with its time in Tertiary, its level as a small
 * word in its tone (never colour alone) and its text. It scrolls inside
 * itself and takes focus, so a keyboard can scroll it, and is named by its
 * title. The server's LogList and a JobPanel's island draw it alike.
 */
export function LogListView({ title, lines, lang, live = false, height = 'md', wrap = false, newestFirst = false, id, className, t, locale, made }: LogListProps & { t: AdminText; locale: Locale; made: string }) {
  const titleId = `${made}-title`
  const wellId = id ?? `${made}-log`
  const shown = newestFirst ? lines.toReversed() : lines
  const hasLevels = lines.some((line) => line.level !== undefined)
  return (
    <section aria-labelledby={titleId} data-log-list="" className={cn('flex min-w-0 flex-col gap-2', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 id={titleId} className="text-sm font-semibold">
          {title}
          <span className="sr-only">, {t('ui.log.zone')}</span>
        </h3>
        <LogTools wellId={wellId} levels={hasLevels} live={live} wrap={wrap} newestFirst={newestFirst} lineCount={lines.length} />
      </div>
      <section
        id={wellId}
        aria-labelledby={titleId}
        // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- the well scrolls inside itself, so a keyboard must reach it
        tabIndex={0}
        lang={lang}
        data-log-well=""
        data-wrap={wrap ? '' : undefined}
        className={cn('overflow-auto rounded-md border bg-background px-3 py-2 font-mono text-xs leading-5 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring', heights[height])}
      >
        {shown.length === 0 ? (
          <p lang={locale} className="font-sans text-muted-foreground">
            {t('ui.log.empty')}
          </p>
        ) : (
          <ol className="flex min-w-max flex-col [[data-wrap]_&]:min-w-0">
            {shown.map((line, at) => {
              const date = line.at ? new Date(line.at) : null
              const time = date && !Number.isNaN(date.getTime()) ? date : null
              return (
                <li key={`${at}-${line.at ?? ''}`} data-level={line.level} className="flex gap-3">
                  {time && (
                    <time dateTime={time.toISOString()} className="shrink-0 text-subtle-foreground tabular-nums">
                      {logTime(time, locale)}
                    </time>
                  )}
                  {line.level && (
                    <span lang={locale} className={cn('w-14 shrink-0 font-sans font-semibold', levelText[line.level])}>
                      {t(`ui.log.levels.${line.level}`)}
                    </span>
                  )}
                  <span className="min-w-0 whitespace-pre text-foreground [[data-wrap]_&]:whitespace-pre-wrap [[data-wrap]_&]:wrap-anywhere">{line.text}</span>
                </li>
              )
            })}
          </ol>
        )}
      </section>
    </section>
  )
}
