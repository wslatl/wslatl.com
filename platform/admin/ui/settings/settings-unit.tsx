import { useId } from 'react'
import { cn } from '../../../lib/cn'
import { contentText } from '../../server/page-language'
import { shortDate } from '../format'
import { Icon } from '../icon'
import { tones } from '../tone'
import { type } from '../type'

/** Where every value of a unit comes from, at once: a unit never mixes stored and .env values. */
export type UnitSource =
  /** All of it from .env, as one unit. */
  | { kind: 'env' }
  /** All of it saved here, as one unit, since this moment (ISO). */
  | { kind: 'stored'; since: string }
  /** Something saved could not be used (a password that does not open, a value that fails its check, a missing key), so all of it comes from .env until it is saved again. */
  | { kind: 'fell-back' }

export type SettingsUnitProps = {
  /** What the names are together: "Default relay login". */
  legend: string
  /** One sentence on what they do together. */
  description?: React.ReactNode
  source: UnitSource
  id?: string
  className?: string
  /** Its fields, each with source={{ kind: 'unit', unit }}, so they show no source line of their own. */
  children: React.ReactNode
}

const chip = (chunks: React.ReactNode) => <code className={type.code}>{chunks}</code>

/**
 * Names that only work together (the admin UI spec, 5.1): the notification
 * site's default relay login (host, port, security, user, password and
 * MAIL_FROM), or a sender's login. They always come from one place, whole,
 * so a .env password never goes to a stored host: the unit is one fieldset
 * with one line for all of it, under its legend, and its fields show none
 * of their own. When part of what was saved cannot be used, all of it comes
 * from .env, and the line says so in the warning tone.
 *
 * Rendered on the server, in the page's language; the fields inside stay
 * the form's.
 */
export function SettingsUnit({ legend, description, source, id, className, children }: SettingsUnitProps) {
  const { t, locale } = contentText()
  const made = useId()
  const lineId = `${id ?? made}-source`
  const fellBack = source.kind === 'fell-back'
  const since = source.kind === 'stored' ? new Date(source.since) : null
  // A server component draws once per request: the moment it draws decides whether the date needs its year.
  // oxlint-disable-next-line react/purity -- rendered on the server, once per request, never again in the browser
  const now = Date.now()
  const line =
    source.kind === 'env'
      ? t.rich('ui.unit.env', { code: chip })
      : source.kind === 'stored'
        ? since && !Number.isNaN(since.getTime())
          ? t('ui.unit.stored', { date: shortDate(since, now, locale) })
          : t('ui.unit.storedNoDate')
        : t.rich('ui.unit.fellBack', { code: chip })
  return (
    <fieldset id={id} data-unit={source.kind} aria-describedby={lineId} className={cn('flex min-w-0 flex-col rounded-md border p-4 @min-[35rem]/section:p-5', fellBack && tones.warning.edge, className)}>
      <legend className={cn(type.subheading, '-ml-1 px-1 text-balance hyphens-auto text-foreground')}>{legend}</legend>
      {description !== undefined && <div className={cn(type.help, 'mt-0.5')}>{description}</div>}
      {/* Where a field's own source line would be, said once for all of them; in warning, with its icon and word, when it fell back. */}
      <p id={lineId} className={cn('mt-1.5', fellBack ? 'flex items-start gap-1.5 text-sm font-medium text-warning' : type.help)}>
        {fellBack && <Icon name="triangle-alert" className="mt-0.5" />}
        <span className="min-w-0 text-pretty">
          {fellBack && <span className="sr-only">{t('ui.tone.warning')} </span>}
          {line}
        </span>
      </p>
      <div className="mt-5 flex flex-col gap-6">{children}</div>
    </fieldset>
  )
}
