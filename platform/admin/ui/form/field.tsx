'use client'

import { useId } from 'react'
import { cn } from '../../../lib/cn'
import { useAdminSetup } from '../../components/admin-setup'
import { useAdminText } from '../../components/admin-text'
import { shortDate } from '../format'
import { Icon } from '../icon'
import { type } from '../type'
import { FieldContext, useFormApi, useNow, type FieldControl } from './context'
import type { Actor, Applies, FieldSource } from './types'

/** Where a setting's value comes from, when it changes, and whether it is locked: the lines under a field (the admin UI spec, 4.12 and 5.1). */
export type SettingNotes = {
  /** The default, as the owner reads it ("587", "60 seconds"), drawn as "Default: 587". A field with a default needs no "(optional)". */
  defaultNote?: string
  /** Settings: where the value in use comes from. */
  source?: FieldSource
  /** Settings: when a change takes effect. */
  applies?: Applies
  /** The app's own words after the applies line, where "at once" needs more. */
  appliesNote?: string
  /** Settings: the stricter direction. The help ends by saying looser values go in .env. */
  tighten?: 'lower' | 'higher'
  /** Read-only, and why: "Only .env can change it, because it decides where installed code comes from." */
  locked?: { reason: string }
  /**
   * Settings: saving a change to it asks for the password again first (the
   * admin UI spec, 4.56 and 5.1): an address a key is sent to, a value the
   * updater reads. A SecretField takes its own.
   */
  stepUp?: boolean
}

export type FieldProps = SettingNotes & {
  /** The name the form sends it under, such as "smtp.host". */
  name: string
  /** The control's id, and the anchor a link to the field uses. The name, by default. */
  id?: string
  label: string
  /** Always visible, under the label. */
  help?: React.ReactNode
  /** From the server render. Once the form has checked the field, its own verdict wins. */
  error?: string
  /** Adds "(optional)" after the label. A field is required unless it says this or has a default. */
  optional?: boolean
  /** A Help page anchor, linked at the end of the help as "What this means". */
  helpHref?: string
  /** Read out with the control, and shown as a TextInput's suffix: "seconds". */
  unit?: string
  className?: string
  /** One control: a kit control, or an app's own that calls useFieldControl(). */
  children: React.ReactElement
}

/** A name as an id: the name itself, with any space made a hyphen, so a link can reach "#smtp.host". */
export const idFor = (name: string) => name.trim().replace(/\s+/g, '-')

/** The ids of a field's parts, from its control's id. */
export const partIds = (id: string) => ({
  label: `${id}-label`,
  help: `${id}-help`,
  error: `${id}-error`,
  unit: `${id}-unit`,
  notes: `${id}-notes`,
  count: `${id}-count`,
})

/**
 * The message a field shows: the form's own verdict once it has checked
 * the field, the server render's until then.
 */
export function useFieldError(name: string, error: string | undefined): string | undefined {
  const form = useFormApi()
  const verdict = form?.errors[name]
  if (verdict === undefined) return error
  return verdict ?? undefined
}

/** A field's frame: in error, a 2px danger rule down its left side, so an error is never colour alone on the control's edge. */
export function fieldFrame(error: boolean, className?: string) {
  return cn('flex min-w-0 flex-col', error && 'border-l-2 border-danger pl-3', className)
}

/** "(optional)", in Secondary at 400, after a label. */
export function OptionalMark() {
  const { t } = useAdminText()
  return <span className="font-normal text-muted-foreground"> {t('ui.optional')}</span>
}

/** The error, 4px under the help: the icon, a hidden "Error:" for screen readers, and the words in the danger tone. Not a live region: the summary is. */
export function FieldErrorLine({ id, message, className }: { id: string; message: string; className?: string }) {
  const { t } = useAdminText()
  return (
    <p id={id} className={cn('mt-1 flex items-start gap-1.5 text-sm font-medium text-danger', className)}>
      <Icon name="circle-alert" className="mt-0.5" />
      <span className="min-w-0 text-pretty break-words">
        <span className="sr-only">{t('ui.errorPrefix')} </span>
        {message}
      </span>
    </p>
  )
}

/** Help under a label, with "What this means" after it when it links to a Help page, and the stricter-only rule when the setting tightens. */
export function FieldHelp({ id, help, helpHref, tighten }: { id: string; help?: React.ReactNode; helpHref?: string; tighten?: 'lower' | 'higher' }) {
  const { t } = useAdminText()
  if (help === undefined && helpHref === undefined && tighten === undefined) return null
  return (
    <p id={id} className={cn(type.help, 'mt-0.5')}>
      {help}
      {tighten !== undefined && (
        <>
          {help !== undefined && ' '}
          {t.rich('ui.settings.tighten', { code: chip })}
        </>
      )}
      {helpHref !== undefined && (
        <>
          {' '}
          <a href={helpHref} className="text-muted-foreground underline decoration-muted-foreground/50 underline-offset-2 transition-control hover:text-foreground hover:decoration-current">
            {t('ui.field.helpLink')}
          </a>
        </>
      )}
    </p>
  )
}

/** A name, a path or a file in a code chip, so a bare .env never reads as " .env". */
export const chip = (chunks: React.ReactNode) => <code className={type.code}>{chunks}</code>

/** The words of an actor's line: an account by its name, or the shared password and the address it was used from. */
export function actorValues(actor: Actor): { actor: 'shared' | 'account'; who: string; ip: string } {
  return actor.kind === 'shared' ? { actor: 'shared', who: '', ip: actor.ip } : { actor: 'account', who: actor.label, ip: '' }
}

const validDate = (iso: string | undefined) => {
  if (!iso) return null
  const date = new Date(iso)
  return Number.isNaN(date.getTime()) ? null : date
}

/**
 * The lines under a setting's control: where the value comes from (or
 * the lock and why), its default, and when a change applies, in that
 * order, each in Secondary. The ids are tied to the control, so a screen
 * reader hears them with it.
 */
export function FieldNotes({ id, defaultNote, source, applies, appliesNote, locked }: SettingNotes & { id: string }) {
  const { t, locale } = useAdminText()
  const form = useFormApi()
  const setup = useAdminSetup()
  const now = useNow()
  const restartHow = form?.restartHow ?? setup.restartHow
  const lines: React.ReactNode[] = []
  if (locked) {
    const where =
      source?.kind === 'env'
        ? t.rich('ui.source.lockedEnv', { name: source.name, code: chip })
        : source?.kind === 'panel'
          ? t.rich('ui.source.lockedPanel', { name: source.name, code: chip })
          : source?.kind === 'compose'
            ? t.rich('ui.source.lockedCompose', { name: source.name, service: source.service, code: chip })
            : source?.kind === 'secret-file'
              ? t.rich('ui.source.lockedFile', { path: source.path, code: chip })
              : null
    lines.push(
      <span key="locked" className="flex items-start gap-1.5">
        <Icon name="lock" className="mt-0.5 size-3.5 text-subtle-foreground" />
        <span className="min-w-0">
          {where}
          {where && ' '}
          {locked.reason}
        </span>
      </span>,
    )
  } else if (source && source.kind !== 'unit') {
    if (source.kind === 'default') {
      lines.push(<span key="source">{defaultNote !== undefined ? t('ui.source.default', { value: defaultNote }) : t('ui.source.defaultPlain')}</span>)
    } else if (source.kind === 'env') {
      lines.push(<span key="source">{t.rich('ui.source.env', { name: source.name, code: chip })}</span>)
    } else if (source.kind === 'panel') {
      lines.push(<span key="source">{t.rich('ui.source.panel', { name: source.name, code: chip })}</span>)
    } else if (source.kind === 'compose') {
      lines.push(<span key="source">{t.rich('ui.source.compose', { name: source.name, service: source.service, code: chip })}</span>)
    } else if (source.kind === 'secret-file') {
      lines.push(<span key="source">{t.rich('ui.source.secretFile', { path: source.path, code: chip })}</span>)
    } else {
      const at = validDate(source.at)
      lines.push(
        <span key="source" suppressHydrationWarning>
          {at ? t('ui.source.savedBy', { ...actorValues(source.by), date: shortDate(at, now, locale) }) : t('ui.source.stored')}
          {source.overrides && source.name && (
            <>
              {' '}
              {t.rich(source.overrides === 'panel' ? 'ui.source.overridesPanel' : source.overrides === 'compose' ? 'ui.source.overridesCompose' : 'ui.source.overridesEnv', {
                name: source.name,
                code: chip,
              })}
            </>
          )}
        </span>,
      )
    }
  }
  if (defaultNote !== undefined && source?.kind !== 'default') lines.push(<span key="default">{t('ui.default', { value: defaultNote })}</span>)
  if (applies) {
    const said =
      applies === 'now'
        ? t('ui.applies.now')
        : applies === 'next-update'
          ? t('ui.applies.nextUpdate')
          : applies === 'next-build'
            ? t('ui.applies.nextBuild')
            : restartHow === 'compose'
              ? t.rich('ui.applies.restartCompose', { code: chip })
              : t('ui.applies.restartPanel')
    lines.push(
      <span key="applies">
        {said}
        {appliesNote && ` ${appliesNote}`}
      </span>,
    )
  }
  if (lines.length === 0) return null
  return (
    <div id={id} className={cn(type.help, 'mt-1.5 flex flex-col gap-0.5')}>
      {lines}
    </div>
  )
}

/** True when a field has any line under its control. */
export const hasNotes = ({ defaultNote, source, applies, locked }: SettingNotes) =>
  locked !== undefined || (source !== undefined && source.kind !== 'unit') || defaultNote !== undefined || applies !== undefined

/**
 * A label, help, an error and one control, tied together (the admin UI
 * spec, 4.12), in GOV.UK's order: label, help, error, control, then what
 * sits under the control (a character count, where the value comes from,
 * when a change applies). The control reads useFieldControl() for its
 * id, name, aria-describedby (the help, error and unit, in that order,
 * then the lines under it), aria-invalid and required, and puts them on
 * the input itself, so a server page writes plain elements:
 *
 *   <Field name="smtp.host" label={t('host')} help={t('hostHelp')}><TextInput mono /></Field>
 *
 * A field is required unless it is optional or has a default. Locked, its
 * control is read-only (never disabled), with the lock and the reason
 * where the source line goes, and the form neither sends nor counts it.
 */
export function Field({ name, id, label, help, error, optional = false, defaultNote, source, applies, appliesNote, tighten, locked, stepUp = false, helpHref, unit, className, children }: FieldProps) {
  const controlId = id ?? idFor(name)
  const ids = partIds(controlId)
  const shown = useFieldError(name, error)
  const notes = { defaultNote, source, applies, appliesNote, locked }
  const described = [
    help !== undefined || helpHref !== undefined || tighten !== undefined ? ids.help : null,
    shown ? ids.error : null,
    unit ? ids.unit : null,
    hasNotes(notes) ? ids.notes : null,
  ].filter(Boolean)
  const control: FieldControl = {
    id: controlId,
    name,
    describedBy: described.length > 0 ? described.join(' ') : undefined,
    invalid: Boolean(shown),
    required: !optional && defaultNote === undefined,
    readOnly: locked !== undefined,
    stepUp,
    unit,
    labelId: ids.label,
    label,
  }
  return (
    <div data-field={name} data-label={label} data-control-id={controlId} data-locked={locked ? '' : undefined} className={fieldFrame(Boolean(shown), className)}>
      <label id={ids.label} htmlFor={controlId} className={cn(type.label, 'hyphens-auto text-foreground')}>
        {label}
        {optional && <OptionalMark />}
      </label>
      <FieldHelp id={ids.help} help={help} helpHref={helpHref} tighten={tighten} />
      {shown && <FieldErrorLine id={ids.error} message={shown} />}
      <div className="mt-2 min-w-0">
        <FieldContext value={control}>{children}</FieldContext>
      </div>
      {unit && (
        <span id={ids.unit} hidden>
          {unit}
        </span>
      )}
      <FieldNotes id={ids.notes} {...notes} />
    </div>
  )
}

/** A stable id for a control outside a Field, made once per instance. */
export function useOwnId(id: string | undefined): string {
  const made = useId()
  return id ?? made
}
