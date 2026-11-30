'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { cn } from '../../../lib/cn'
import { useAdminSetup } from '../../components/admin-setup'
import { useAdminText } from '../../components/admin-text'
import { AlertBox } from '../alert-box'
import { Button } from '../button'
import { clockTime } from '../format'
import { IconButton } from '../icon-button'
import { Modal } from '../modal'
import { type } from '../type'
import { FieldErrorLine } from './field'
import { controlBox, innerInput } from './text-input'

/** What the dialog hands back: the password, and the code from an authenticator app where the app asks for one. */
export type StepUpAnswer = { password: string; code?: string }

/** The answer as it travels in the request beside the change: { password, code? }. */
export function stepUpJson(answer: StepUpAnswer): { [key: string]: string } {
  return answer.code === undefined ? { password: answer.password } : { password: answer.password, code: answer.code }
}

export type StepUpDialogProps = {
  /** What needs it, in the fields' own words: "The GitHub token", "Update step minutes". */
  reasons: readonly string[]
  /** Repeats the save: "Save changes". */
  confirmLabel: string
  /** password-and-code: accounts with two-factor sign-in also give a code. */
  kind?: 'password' | 'password-and-code'
  /** The last password was not right: the field is cleared and focused, with the words. */
  wrong?: boolean
  /** Why it did not go through, in the route's words, such as too many attempts. */
  problem?: string
  /** No notice can be sent for this change, and why. It still saves. */
  noNotice?: string
  pending?: boolean
  onConfirm: (answer: StepUpAnswer) => void
  /** Escape, Cancel or Close: nothing is saved, and the form keeps its values. */
  onCancel: () => void
  /**
   * The code step of a verified save: a code went out through the new
   * login, and the change is saved once it is typed back here.
   */
  verify?: {
    sentTo: string
    expiresAt?: string
    wrong?: boolean
    expired?: boolean
    onCode: (code: string) => void
    onResend: () => void
  }
}

/**
 * The password asked again (the admin UI spec, 4.56), before a change a
 * stolen two-hour session must not make on its own: a secret saved,
 * replaced or cleared, an address a key is sent to, a value the updater
 * reads. Worded by how the app signs in: the admin password on the shared
 * password, your password on an app with accounts. The password travels in
 * the same request as the change and is kept nowhere: the dialog forgets
 * it as soon as it hands it over.
 *
 * For a verified save the same dialog then asks for the code that went out
 * through the new login. It is the one stacked layer over a Dialog, and
 * Escape closes it alone.
 */
export function StepUpDialog({ reasons, confirmLabel, kind = 'password', wrong = false, problem, noNotice, pending = false, onConfirm, onCancel, verify }: StepUpDialogProps) {
  const { t, locale } = useAdminText()
  const setup = useAdminSetup()
  const made = useId()
  const formId = `${made}-form`
  const password = useRef<HTMLInputElement>(null)
  const code = useRef<HTMLInputElement>(null)
  const [shown, setShown] = useState(false)
  const [caps, setCaps] = useState(false)
  const [resentAt, setResentAt] = useState(0)
  const [now, setNow] = useState(() => Date.now())

  // A wrong password: the field is emptied and focused, ready to type again,
  // after every wrong answer, not only the first (each one ends a pending post).
  useEffect(() => {
    if (pending || !wrong || !password.current) return
    password.current.value = ''
    password.current.focus()
  }, [wrong, pending])
  useEffect(() => {
    if (pending || !verify?.wrong || !code.current) return
    code.current.value = ''
    code.current.focus()
  }, [verify?.wrong, pending])
  useEffect(() => {
    if (!resentAt) return
    const timer = setInterval(() => setNow(Date.now()), 1000)
    return () => clearInterval(timer)
  }, [resentAt])

  const waiting = resentAt > 0 && now - resentAt < 60_000
  const title = verify ? t('ui.verify.title') : t('ui.stepUp.title', { auth: setup.signIn === 'account' ? 'account' : 'shared' })
  const expires = verify?.expiresAt ? new Date(verify.expiresAt) : null

  function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    // Its own form: the save around it never sees this submit.
    event.stopPropagation()
    if (pending) return
    if (verify) {
      const typed = code.current?.value.trim() ?? ''
      if (typed !== '' && !verify.expired) verify.onCode(typed)
      return
    }
    const typed = password.current?.value ?? ''
    if (typed === '') {
      password.current?.focus()
      return
    }
    const answer: StepUpAnswer = { password: typed }
    if (kind === 'password-and-code') answer.code = code.current?.value.trim() ?? ''
    // Handed over once, then forgotten here.
    if (password.current) password.current.value = ''
    onConfirm(answer)
  }

  const passwordId = `${made}-password`
  const codeId = `${made}-code`
  return (
    <Modal
      title={title}
      size="sm"
      onClose={() => {
        if (!pending) onCancel()
      }}
      initialFocus={verify ? codeId : passwordId}
      // Described by what needs the password, or by where the code went, so a screen reader hears why it opened.
      describedBy={verify ? `${made}-sent` : `${made}-reasons`}
      footer={
        <>
          <Button onClick={onCancel} disabled={pending}>
            {t('ui.dialog.cancel')}
          </Button>
          <Button
            type="submit"
            form={formId}
            variant="primary"
            pending={pending}
            pendingLabel={t('ui.form.saving')}
            disabledReason={verify?.expired ? t('ui.verify.expired') : undefined}
          >
            {confirmLabel}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} noValidate className="flex flex-col gap-4">
        {problem && (
          <AlertBox tone="danger" live="assertive" prefix={t('ui.tone.danger')}>
            {problem}
          </AlertBox>
        )}
        {verify ? (
          <>
            <p id={`${made}-sent`} className="text-sm text-pretty text-foreground">
              {t('ui.verify.body', { address: verify.sentTo })}
            </p>
            <div className="flex flex-col">
              <label htmlFor={codeId} className={type.label}>
                {t('ui.verify.code')}
              </label>
              {verify.wrong && <FieldErrorLine id={`${codeId}-error`} message={t('ui.verify.wrong')} />}
              {verify.expired && <FieldErrorLine id={`${codeId}-error`} message={t('ui.verify.expired')} />}
              <div className={cn(controlBox({ invalid: verify.wrong || verify.expired }), 'mt-2 w-[calc(10ch+2rem)] max-w-full')}>
                <input
                  ref={code}
                  id={codeId}
                  autoComplete="one-time-code"
                  inputMode="numeric"
                  spellCheck={false}
                  aria-invalid={verify.wrong || verify.expired || undefined}
                  aria-describedby={[verify.wrong || verify.expired ? `${codeId}-error` : null, expires ? `${codeId}-until` : null].filter(Boolean).join(' ') || undefined}
                  className={cn(innerInput, 'font-mono tracking-widest')}
                />
              </div>
              {expires && !Number.isNaN(expires.getTime()) && (
                <p id={`${codeId}-until`} className={cn(type.help, 'mt-1.5')}>
                  {t('ui.verify.until', { time: clockTime(expires, locale) })}
                </p>
              )}
            </div>
            <p className="text-sm">
              <Button
                variant="link"
                disabledReason={waiting ? t('ui.verify.wait') : undefined}
                onClick={() => {
                  setResentAt(Date.now())
                  setNow(Date.now())
                  verify.onResend()
                }}
              >
                {t('ui.verify.resend')}
              </Button>
            </p>
          </>
        ) : (
          <>
            <div id={`${made}-reasons`}>
              <p className="text-sm text-foreground">{t('ui.stepUp.reasons')}</p>
              <ul className="mt-1.5 flex list-disc flex-col gap-0.5 pl-5 text-sm text-foreground">
                {reasons.map((reason) => (
                  <li key={reason} className="break-words">
                    {reason}
                  </li>
                ))}
              </ul>
            </div>
            {noNotice && (
              <AlertBox tone="warning" prefix={t('ui.tone.warning')}>
                {t('ui.stepUp.noNotice', { reason: noNotice })}
              </AlertBox>
            )}
            <div className="flex flex-col">
              <label htmlFor={passwordId} className={type.label}>
                {t('ui.stepUp.password')}
              </label>
              {wrong && <FieldErrorLine id={`${passwordId}-error`} message={t('ui.stepUp.wrong')} />}
              <div className={cn(controlBox({ invalid: wrong }), 'mt-2')}>
                <input
                  ref={password}
                  id={passwordId}
                  type={shown ? 'text' : 'password'}
                  autoComplete="current-password"
                  autoCapitalize="off"
                  spellCheck={false}
                  aria-invalid={wrong || undefined}
                  aria-describedby={[`${made}-reasons`, wrong ? `${passwordId}-error` : null, caps ? `${passwordId}-caps` : null].filter(Boolean).join(' ')}
                  onKeyDown={(event) => setCaps(event.getModifierState('CapsLock'))}
                  onKeyUp={(event) => setCaps(event.getModifierState('CapsLock'))}
                  className={innerInput}
                />
                <IconButton icon={shown ? 'eye-off' : 'eye'} label={t('ui.stepUp.show')} pressed={shown} size="sm" tooltip={false} onClick={() => setShown((was) => !was)} className="mr-1 shrink-0" />
              </div>
              {caps && (
                <p id={`${passwordId}-caps`} className="mt-1.5 text-[13px]/[18px] font-medium text-warning">
                  {t('ui.stepUp.capsLock')}
                </p>
              )}
            </div>
            {kind === 'password-and-code' && (
              <div className="flex flex-col">
                <label htmlFor={codeId} className={type.label}>
                  {t('ui.stepUp.code')}
                </label>
                <div className={cn(controlBox({}), 'mt-2 w-[calc(10ch+2rem)] max-w-full')}>
                  <input ref={code} id={codeId} autoComplete="one-time-code" inputMode="numeric" spellCheck={false} className={cn(innerInput, 'font-mono tracking-widest')} />
                </div>
              </div>
            )}
          </>
        )}
      </form>
    </Modal>
  )
}
