'use client'

import { useEffect, useId, useRef, useState, useSyncExternalStore } from 'react'
import { cn } from '../../../lib/cn'
import { useAdminText } from '../../components/admin-text'
import { Button } from '../button'
import { relativeTime, shortDate } from '../format'
import { Icon } from '../icon'
import { IconButton } from '../icon-button'
import { InlineResultSlot, useInlineResult } from '../inline-result'
import { type } from '../type'
import { useFormApi, useFormValue, useNotifyForm, useNow } from './context'
import { actorValues, chip, FieldErrorLine, FieldNotes, fieldFrame, hasNotes, idFor, partIds, useFieldError } from './field'
import { errorText, postJson } from './post'
import { SecretReveal } from './secret-reveal'
import { StepUpDialog, stepUpJson, type StepUpAnswer } from './step-up-dialog'
import { TestButton } from './test-button'
import { controlBox, innerInput } from './text-input'
import type { AdminRoute, Applies, SecretRevealData, SecretState } from './types'

export type SecretFieldProps = {
  /** The name the form sends the change under. */
  name: string
  label: string
  help?: React.ReactNode
  /** What the page knows about the secret: never its value, nor its length. */
  state: SecretState
  /** The server makes a value, saves it and shows it once: "Make a new token". */
  generate?: { route: AdminRoute; label: string }
  /** "Clear the saved value", which leaves a mark that stops the .env value applying too. */
  removable?: boolean
  /** A change asks for the password again before it is saved (the admin UI spec, 4.56): every stored secret. */
  stepUp?: boolean
  /**
   * The key is sent only to this address. name is the setting that holds
   * the address: the name in .env when only .env can change it, or the
   * field's name on this page when it can be changed here, which then
   * clears this secret unless it is entered again.
   */
  bound?: { to: string; name: string; editableHere: boolean }
  applies?: Applies
  appliesNote?: string
  /** "Check the token": a TestButton beside it, which uses what is typed, or the saved value on the server. */
  test?: { route: AdminRoute; label: string }
  error?: string
  id?: string
  className?: string
}

type Local = SecretState | { saved: 'now' } | { cleared: 'now' }

const isOff = (state: Local): state is { off: string } => 'off' in state
const isTombstone = (state: Local): state is Extract<SecretState, { cleared: object }> => 'cleared' in state && typeof state.cleared === 'object'
const hasValue = (state: Local) => ('set' in state && state.set === true) || 'saved' in state

const noSubscribe = () => () => {}

/** Ten fixed dots: never the real length. */
function Dots() {
  return (
    <span aria-hidden="true" className="flex shrink-0 items-center gap-1">
      {Array.from({ length: 10 }, (_, index) => (
        <span key={index} className="size-1.5 rounded-full bg-muted-foreground" />
      ))}
    </span>
  )
}

/**
 * The field that makes "settings without .env" safe (the admin UI spec,
 * 4.19 and 5.6). A saved secret never comes back to the browser, not even
 * masked: the page knows only whether one is set, where from, when and by
 * whom. So the field shows ten fixed dots and that line, with Replace;
 * Show only ever shows what the owner is typing now, and there is no Copy.
 *
 * The form sends nothing to keep the value, { "set": "..." } to replace it
 * and { "clear": true } to remove it. With stepUp, a save that sets or
 * clears it asks for the password first.
 */
export function SecretField({ name, label, help, state, generate, removable = false, stepUp = false, bound, applies, appliesNote, test, error, id, className }: SecretFieldProps) {
  const { t, locale } = useAdminText()
  const form = useFormApi()
  const made = useId()
  const fieldId = id ?? idFor(name)
  const ids = partIds(fieldId)
  const inputId = fieldId
  const shownError = useFieldError(name, error)
  const [current, setCurrent] = useState<Local>(state)
  const off = isOff(current)
  const notSet = !off && !hasValue(current) && !isTombstone(current) && !('cleared' in current)
  const [replacing, setReplacing] = useState(notSet)
  const [clearing, setClearing] = useState(false)
  const [visible, setVisible] = useState(false)
  const [reveal, setReveal] = useState<SecretRevealData | null>(null)
  const [askPassword, setAskPassword] = useState<{ wrong?: boolean; message?: string } | null>(null)
  const [busy, setBusy] = useState(false)
  const result = useInlineResult()
  const input = useRef<HTMLInputElement>(null)
  const replaceButton = useRef<HTMLButtonElement>(null)

  // A bound address changed on this page: the key goes with it unless it is entered again.
  const boundValue = useFormValue(bound?.editableHere ? bound.name : '')
  const boundMoved = Boolean(bound?.editableHere && form && JSON.stringify(boundValue ?? null) !== JSON.stringify(form.initial(bound.name) ?? null))
  // The bound field's own label, read from the page once it is there; the server's render, and the browser's first, name the setting.
  const boundLabel = useSyncExternalStore(
    noSubscribe,
    () => (bound?.editableHere ? (document.querySelector(`[data-field="${CSS.escape(bound.name)}"]`)?.getAttribute('data-label') ?? bound.name) : (bound?.name ?? '')),
    () => bound?.name ?? '',
  )
  const now = useNow()

  const typing = replacing && !off
  const action = clearing || (boundMoved && !typing) ? 'clear' : typing ? 'set' : 'keep'
  useNotifyForm(action)

  useEffect(() => {
    if (!form) return
    const undo = form.onReset(() => {
      setReplacing(!hasValue(current) && !isTombstone(current) && !isOff(current))
      setClearing(false)
      setVisible(false)
      if (input.current) input.current.value = ''
    })
    const saved = form.onSaved((sent) => {
      const change = sent[name]
      if (change === null || typeof change !== 'object' || Array.isArray(change)) return
      if ('set' in change) {
        setCurrent({ saved: 'now' })
        setReplacing(false)
      } else if ('clear' in change) {
        setCurrent({ cleared: 'now' })
        setReplacing(false)
      }
      setClearing(false)
      setVisible(false)
      if (input.current) input.current.value = ''
    })
    return () => {
      undo()
      saved()
    }
  }, [form, name, current])

  async function make(stepUpAnswer?: StepUpAnswer) {
    if (!generate) return
    setBusy(true)
    result.clear()
    const { status, data } = await postJson(generate.route, stepUpAnswer ? { stepUp: stepUpJson(stepUpAnswer) } : {})
    setBusy(false)
    if (status === 428) {
      const asked = data.stepUp as { wrong?: boolean } | undefined
      setAskPassword({ wrong: asked?.wrong === true })
      return
    }
    setAskPassword(null)
    if (status >= 200 && status < 300 && data.reveal && typeof data.reveal === 'object') {
      setReveal(data.reveal as SecretRevealData)
      return
    }
    result.show({
      tone: 'danger',
      message: status === 0 ? t('ui.form.unreachable') : status === 401 ? t('ui.form.sessionEnded') : (errorText(data) ?? t('ui.form.answered', { status })),
      lasts: 'until-next',
    })
  }

  // What is true now, in one line.
  let status: React.ReactNode
  if (off) status = <span className="text-warning">{t('ui.secret.off', { reason: current.off })}</span>
  else if ('saved' in current) status = t('ui.secret.savedNow')
  else if ('cleared' in current && current.cleared === 'now') status = t('ui.secret.clearedNow')
  else if (isTombstone(current)) {
    const at = new Date(current.cleared.at)
    status = (
      <>
        <span suppressHydrationWarning>{t('ui.secret.cleared', { ...actorValues(current.cleared.by), date: Number.isNaN(at.getTime()) ? '' : shortDate(at, now, locale) })}</span>
        {current.cleared.envStillSet && <> {t.rich('ui.secret.envStill', { name: current.envName, code: chip })}</>}
      </>
    )
  } else if ('set' in current && current.set && current.source === 'stored') {
    const at = current.changedAt ? new Date(current.changedAt) : null
    const when = at && !Number.isNaN(at.getTime()) ? relativeTime(at, now, locale) : null
    status = (
      <span suppressHydrationWarning>
        {when === null ? t('ui.secret.savedHereNoDate') : current.changedBy ? t('ui.secret.savedHere', { ...actorValues(current.changedBy), when }) : t('ui.secret.savedHereWhen', { when })}
      </span>
    )
  } else if ('set' in current && current.set) {
    status = current.source === 'panel' ? t.rich('ui.secret.fromPanel', { name: current.envName, code: chip }) : t.rich('ui.secret.fromEnv', { name: current.envName, code: chip })
  }

  const fromEnvironment = 'set' in current && current.set === true && (current.source === 'env' || current.source === 'panel')
  const reopenLabel = fromEnvironment || isTombstone(current) || 'cleared' in current ? t('ui.secret.enterHere') : t('ui.secret.replace')
  const notes = { applies, appliesNote }
  const helpLine = (
    <p id={ids.help} className={cn(type.help, 'mt-0.5')}>
      {notSet && !('cleared' in current) && <>{t('ui.secret.notSet')} </>}
      {typing && !notSet && <>{t('ui.secret.keep')} </>}
      {help}
    </p>
  )
  const describedBy = [ids.help, shownError ? ids.error : null, `${made}-bound`, hasNotes(notes) ? ids.notes : null].filter(Boolean).join(' ')

  return (
    <div data-field={name} data-label={label} data-control-id={typing ? inputId : `${made}-replace`} className={fieldFrame(Boolean(shownError), cn('min-w-0', className))}>
      <input
        type="hidden"
        name={name}
        data-kind="secret"
        data-managed=""
        data-secret={action}
        data-secret-from={inputId}
        data-step-up={stepUp ? '' : undefined}
      />
      {typing ? (
        <label id={ids.label} htmlFor={inputId} className={cn(type.label, 'hyphens-auto text-foreground')}>
          {label}
        </label>
      ) : (
        <p id={ids.label} className={cn(type.label, 'hyphens-auto text-foreground')}>
          {label}
        </p>
      )}
      {helpLine}
      {shownError && <FieldErrorLine id={ids.error} message={shownError} />}
      {!notSet && (
        <fieldset aria-labelledby={ids.label} className="mt-2 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2">
          {hasValue(current) && <Dots />}
          <span className={cn('min-w-0 basis-full text-sm text-pretty break-words text-muted-foreground min-[25rem]:basis-auto', clearing && 'line-through')}>{status}</span>
          <span className="flex w-full flex-wrap items-center gap-2 min-[25rem]:w-auto">
            <Button
              ref={replaceButton}
              id={`${made}-replace`}
              size="sm"
              aria-expanded={typing}
              aria-controls={`${made}-area`}
              disabledReason={off ? current.off : undefined}
              onClick={() => {
                setClearing(false)
                setReplacing((was) => !was)
                if (!typing) requestAnimationFrame(() => input.current?.focus())
              }}
              fullWidth="phone"
            >
              {reopenLabel}
            </Button>
            {removable && hasValue(current) && !clearing && !typing && (
              <Button size="sm" variant="ghost" onClick={() => setClearing(true)}>
                {t('ui.secret.clear')}
              </Button>
            )}
            {generate && !off && (
              // With stepUp the password comes first, before anything is posted; a route that wants it anyway answers 428 and is asked again.
              <Button size="sm" variant="secondary" icon="refresh-cw" pending={busy} onClick={() => (stepUp ? setAskPassword({}) : make())}>
                {generate.label}
              </Button>
            )}
          </span>
        </fieldset>
      )}
      {clearing && (
        <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-warning">
          <span className="flex items-center gap-1.5">
            <Icon name="triangle-alert" />
            {t('ui.secret.willClear')}
          </span>
          <Button variant="link" onClick={() => setClearing(false)}>
            {t('ui.secret.keepCurrent')}
          </Button>
        </p>
      )}
      <div id={`${made}-area`} hidden={!typing} className="mt-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className={cn(controlBox({ invalid: Boolean(shownError) }), 'min-w-0 flex-1 basis-60')}>
            <input
              ref={input}
              id={inputId}
              type={visible ? 'text' : 'password'}
              autoComplete="new-password"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              aria-invalid={shownError ? true : undefined}
              aria-describedby={describedBy}
              onInput={() => form?.notify()}
              className={cn(innerInput, 'font-mono')}
            />
            <IconButton icon={visible ? 'eye-off' : 'eye'} label={t('ui.secret.show')} pressed={visible} size="sm" tooltip={false} onClick={() => setVisible((was) => !was)} className="mr-1 shrink-0" />
          </div>
        </div>
        {!notSet && (
          <Button
            variant="link"
            className="mt-2"
            onClick={() => {
              setReplacing(false)
              setVisible(false)
              if (input.current) input.current.value = ''
              form?.notify()
              replaceButton.current?.focus()
            }}
          >
            {t('ui.secret.keepCurrent')}
          </Button>
        )}
      </div>
      {test && (
        <div className="mt-3">
          <TestButton route={test.route} label={test.label} fields={[name]} />
        </div>
      )}
      <div id={`${made}-bound`} className="empty:hidden">
        {bound && !bound.editableHere && <p className={cn(type.help, 'mt-1.5')}>{t.rich('ui.secret.boundEnv', { host: bound.to, name: bound.name, code: chip })}</p>}
        {bound?.editableHere && !boundMoved && <p className={cn(type.help, 'mt-1.5')}>{t.rich('ui.secret.boundHere', { host: bound.to, field: boundLabel, code: chip })}</p>}
        {boundMoved && !typing && (
          <p className="mt-1.5 flex items-start gap-1.5 text-sm text-warning">
            <Icon name="triangle-alert" className="mt-0.5" />
            {t('ui.secret.boundChanged', { field: boundLabel })}
          </p>
        )}
      </div>
      <FieldNotes id={ids.notes} {...notes} />
      <InlineResultSlot id={`${made}-result`} result={result.result} className="mt-2" />
      {askPassword && (
        <StepUpDialog
          reasons={[label]}
          confirmLabel={generate?.label ?? t('ui.form.save')}
          wrong={askPassword.wrong}
          pending={busy}
          onConfirm={(answer) => make(answer)}
          onCancel={() => setAskPassword(null)}
        />
      )}
      {reveal && (
        <SecretReveal
          {...reveal}
          onDone={() => {
            setReveal(null)
            setCurrent({ saved: 'now' })
            setReplacing(false)
          }}
        />
      )}
    </div>
  )
}
