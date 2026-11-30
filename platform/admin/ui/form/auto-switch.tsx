'use client'

import { useId, useRef, useState } from 'react'
import { useAdminText } from '../../components/admin-text'
import { Button } from '../button'
import { InlineResultSlot, useInlineResult } from '../inline-result'
import { Modal } from '../modal'
import { type } from '../type'
import { errorText, postJson } from './post'
import { StepUpDialog, stepUpJson, type StepUpAnswer } from './step-up-dialog'
import { Switch, type SwitchProps } from './switch'
import type { AdminRoute, Json } from './types'

export type AutoSwitchProps = Omit<SwitchProps, 'checked' | 'defaultChecked' | 'onChange' | 'error'> & {
  /** Whether it is on now, as the page was drawn. */
  on: boolean
  /** Where the change is posted, at once: { ...body, on, reason? }. */
  route: AdminRoute
  body?: Record<string, Json>
  /**
   * Asks why before the change is posted, for a change that affects someone
   * else (a recipient's mail, a monitor's alerts) where the record should
   * say why. The reason travels with the post and comes back as the
   * switch's stateReason.
   */
  askReason?: {
    /** The field's label: "Why". */
    label?: string
    required?: boolean
    /** Up to three chips that fill it: "They asked by email". */
    suggestions?: readonly string[]
    /** The dialog's title for each direction, naming what changes: "Turn off Invoices for client@example.com?" */
    title?: { on: string; off: string }
    /** The confirm button, repeating the change: "Turn off". */
    confirm?: { on: string; off: string }
  }
}

/**
 * A switch that saves itself (the admin UI spec, 4.16), only ever outside
 * a form: a monitor's pause in its row, a recipient's categories. It flips
 * at once and posts; "Saving", then "Saved" for 2 seconds beside it, or it
 * flips back and says why in the danger tone. With askReason it first asks
 * why in a small dialog; Cancel puts it back. With stepUp it asks for the
 * password before it posts, and sends it in the same request; a route that
 * wants it anyway answers 428 and is asked again. The route answers
 * { ok: true, stateReason? }, the new line under the switch.
 */
export function AutoSwitch({ on, route, body = {}, askReason, label, stateReason: stateReasonProp, stepUp: asksPassword = false, ...props }: AutoSwitchProps) {
  const { t } = useAdminText()
  const made = useId()
  const [checked, setChecked] = useState(on)
  const [stateReason, setStateReason] = useState(stateReasonProp)
  const [asking, setAsking] = useState<boolean | null>(null)
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState(false)
  const [stepUp, setStepUp] = useState<{ next: boolean; reason?: string; wrong?: boolean } | null>(null)
  const [pending, setPending] = useState(false)
  const result = useInlineResult()
  const reasonField = useRef<HTMLTextAreaElement>(null)

  async function send(next: boolean, why?: string, answer?: StepUpAnswer) {
    setPending(true)
    setChecked(next)
    result.show({ tone: 'pending', message: t('ui.form.saving') })
    const { status, data } = await postJson(route, { ...body, on: next, ...(why ? { reason: why } : {}), ...(answer ? { stepUp: stepUpJson(answer) } : {}) })
    setPending(false)
    if (status === 428) {
      result.clear()
      setChecked(!next)
      setStepUp({ next, reason: why, wrong: (data.stepUp as { wrong?: boolean } | undefined)?.wrong === true })
      return
    }
    setStepUp(null)
    if (status >= 200 && status < 300) {
      if (typeof data.stateReason === 'string') setStateReason({ text: data.stateReason })
      result.show({ tone: 'success', message: t('ui.form.saved'), lasts: 'brief' })
      return
    }
    // It did not change: back as it was, and why, until it is used again.
    setChecked(!next)
    const said = status === 0 ? t('ui.form.unreachable') : status === 401 ? t('ui.form.sessionEnded') : (errorText(data) ?? t('ui.form.answered', { status }))
    result.show({ tone: 'danger', message: t('ui.switch.notChanged', { reason: said }), lasts: 'until-next' })
  }

  function confirmReason() {
    const why = reason.trim()
    if (askReason?.required && why === '') {
      setReasonError(true)
      reasonField.current?.focus()
      return
    }
    const next = asking === true
    setAsking(null)
    // The reason first, then the password, then one post with both.
    if (asksPassword) setStepUp({ next, reason: why || undefined })
    else void send(next, why || undefined)
  }

  const direction = asking === true ? 'on' : 'off'
  return (
    <div className="flex min-w-0 flex-col gap-1.5">
      <Switch
        {...props}
        label={label}
        stateReason={stateReason}
        checked={checked}
        aria-describedby={result.result ? `${made}-result` : undefined}
        onChange={(event) => {
          if (pending) return
          const next = event.currentTarget.checked
          if (askReason) {
            setReason('')
            setReasonError(false)
            setAsking(next)
            return
          }
          // With stepUp the password is asked before anything is posted; the switch stays as it was until it goes through.
          if (asksPassword) setStepUp({ next })
          else void send(next)
        }}
      />
      <InlineResultSlot id={`${made}-result`} result={result.result} />
      {asking !== null && askReason && (
        <Modal
          title={askReason.title?.[direction] ?? (asking ? t('ui.switch.turnOn', { label }) : t('ui.switch.turnOff', { label }))}
          size="sm"
          onClose={() => setAsking(null)}
          initialFocus={`${made}-why`}
          footer={
            <>
              <Button onClick={() => setAsking(null)}>{t('ui.dialog.cancel')}</Button>
              <Button variant="primary" onClick={confirmReason}>
                {askReason.confirm?.[direction] ?? (asking ? t('ui.switch.confirmOn') : t('ui.switch.confirmOff'))}
              </Button>
            </>
          }
        >
          <div className="flex flex-col">
            <label htmlFor={`${made}-why`} className={type.label}>
              {askReason.label ?? t('ui.switch.why')}
              {!askReason.required && <span className="font-normal text-muted-foreground"> {t('ui.optional')}</span>}
            </label>
            {reasonError && (
              <p id={`${made}-why-error`} className="mt-1 text-sm font-medium text-danger">
                <span className="sr-only">{t('ui.errorPrefix')} </span>
                {t('ui.check.required')}
              </p>
            )}
            <textarea
              ref={reasonField}
              id={`${made}-why`}
              rows={3}
              value={reason}
              aria-invalid={reasonError || undefined}
              aria-describedby={reasonError ? `${made}-why-error` : undefined}
              onChange={(event) => {
                setReason(event.currentTarget.value)
                if (reasonError) setReasonError(false)
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                  event.preventDefault()
                  confirmReason()
                }
              }}
              className="mt-2 block min-h-[calc(3lh+1rem+2px)] w-full resize-y rounded-md border border-input bg-field px-3 py-2 text-base text-foreground focus-visible:border-ring sm:pointer-fine:text-sm"
            />
            {askReason.suggestions && askReason.suggestions.length > 0 && (
              <ul aria-label={t('ui.switch.suggestions')} className="mt-3 flex flex-wrap gap-2">
                {askReason.suggestions.slice(0, 3).map((suggestion) => (
                  <li key={suggestion}>
                    <button
                      type="button"
                      onClick={() => {
                        setReason(suggestion)
                        setReasonError(false)
                        reasonField.current?.focus()
                      }}
                      className="inline-flex min-h-8 items-center rounded-full border border-input bg-field px-3 text-[13px]/[18px] text-foreground transition-control hover:border-muted-foreground hover:bg-accent pointer-coarse:min-h-11"
                    >
                      {suggestion}
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </Modal>
      )}
      {stepUp && (
        <StepUpDialog
          reasons={[label]}
          confirmLabel={stepUp.next ? t('ui.switch.confirmOn') : t('ui.switch.confirmOff')}
          wrong={stepUp.wrong}
          pending={pending}
          onConfirm={(answer) => send(stepUp.next, stepUp.reason, answer)}
          onCancel={() => setStepUp(null)}
        />
      )}
    </div>
  )
}
