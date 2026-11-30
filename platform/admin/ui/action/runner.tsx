'use client'

import { useRouter } from 'next/navigation'
import { createContext, startTransition, useCallback, useContext, useId, useLayoutEffect, useRef, useState } from 'react'
import { cn } from '../../../lib/cn'
import { useAdminSetup } from '../../components/admin-setup'
import { useAdminText } from '../../components/admin-text'
import { AlertBox } from '../alert-box'
import { Button } from '../button'
import { useInlineResult, type InlineResultValue } from '../inline-result'
import { Modal } from '../modal'
import { toast } from '../toast'
import { type } from '../type'
import { errorText, postJson } from '../form/post'
import { SecretReveal } from '../form/secret-reveal'
import { StepUpDialog, stepUpJson, type StepUpAnswer } from '../form/step-up-dialog'
import type { Json, SecretRevealData } from '../form/types'
import { adminAddress } from './address'
import type { ActionAnswer, ConfirmSpec, PostAction } from './types'

/**
 * Where a result shows when the control that acted cannot hold it: a
 * Menu's item sits in a popover that closes as it is chosen, so its result
 * shows beside the Menu's button instead.
 */
export type ActionResultTarget = { show: (result: InlineResultValue) => void; clear: () => void }
export const ActionResultContext = createContext<ActionResultTarget | null>(null)

/**
 * What a list around an action lends it (a Table's frame): how to draw the
 * page again so the rows show it as busy meanwhile, where a failure is said
 * above the rows, and whether rows are ticked, while which the rows' own
 * actions wait.
 */
export type ActionScope = {
  refresh: () => void
  failed: (failure: { label: string; subject?: string; message: string }) => void
  selecting: boolean
}
export const ActionScopeContext = createContext<ActionScope | null>(null)

/** A confirm's words as a ConfirmDialog gives them: its body may be markup. */
export type ConfirmWords = Omit<ConfirmSpec, 'body'> & { body: React.ReactNode; tone?: 'default' | 'danger' }

export type RunnerOptions = {
  /** In place of the descriptor's own confirm: a ConfirmDialog's words. */
  confirm?: ConfirmWords
  /** What it acts on, by name, for a failure said above a list: "API". */
  subject?: string
  /** The body to send, worked out as it is sent: a bulk action's ticked rows. */
  body?: () => Record<string, Json>
  /** Called once it went through, before the toast and the move: a bulk bar clears its selection. */
  onDone?: () => void
  /** A bulk action, which acts on the ticked rows themselves: it never waits for them to be unticked. */
  forSelection?: boolean
}

type Step =
  | { kind: 'confirm' }
  | { kind: 'password'; reasons: string[]; wrong?: boolean; problem?: string }
  | { kind: 'reveal'; reveal: SecretRevealData; finish: () => void }

const text = (value: unknown): string | null => (typeof value === 'string' && value.trim() !== '' ? value.trim() : null)

/** A secret to show once, when the answer carries one whole. */
function revealOf(value: unknown): SecretRevealData | null {
  if (value === null || typeof value !== 'object') return null
  const reveal = value as Record<string, unknown>
  if (typeof reveal.title !== 'string' || !Array.isArray(reveal.items)) return null
  const items = reveal.items.filter(
    (item): item is SecretRevealData['items'][number] => item !== null && typeof item === 'object' && typeof item.label === 'string' && typeof item.value === 'string',
  )
  if (items.length === 0) return null
  return { title: reveal.title, items, note: typeof reveal.note === 'string' ? reveal.note : undefined }
}

/**
 * Runs a post descriptor (the admin UI spec, 4.0), as every island that
 * acts does: its confirm first, if it has one, its reason if it asks why,
 * and the password if it says so, each a step of the same dialog; then one
 * JSON POST to its route. On 2xx a secret shows once in the dialog's place,
 * then the result beside the control, the toast, and the page drawn again
 * or the move to another admin page. On 428 the password is asked and the
 * same post sent again with it, so the server decides. A failure is said
 * where the action was, inside the dialog while one is open, never in a
 * toast. The route checks everything again: this is a convenience, never
 * a permission.
 */
export function useActionRunner(action: PostAction, options: RunnerOptions = {}) {
  const { t, locale } = useAdminText()
  const setup = useAdminSetup()
  const router = useRouter()
  const local = useInlineResult()
  const target = useContext(ActionResultContext)
  const scope = useContext(ActionScopeContext)
  const [step, setStep] = useState<Step | null>(null)
  const [pending, setPending] = useState(false)
  const [problem, setProblem] = useState<{ text: string; session: boolean } | null>(null)
  const [typed, setTyped] = useState('')
  const [reason, setReason] = useState('')
  const [reasonError, setReasonError] = useState(false)
  const stepNow = useRef<Step | null>(null)
  const reasonSent = useRef<string | null>(null)
  useLayoutEffect(() => {
    stepNow.current = step
  }, [step])

  const confirm: ConfirmWords | null = options.confirm ?? (action.confirm ? { ...action.confirm, tone: action.tone } : null)
  const report = target?.show ?? local.show
  const clear = target?.clear ?? local.clear

  const close = useCallback(() => {
    setStep(null)
    setProblem(null)
  }, [])

  function succeed(data: Record<string, unknown>) {
    const answer = data as Partial<ActionAnswer>
    const finish = () => {
      setStep(null)
      setProblem(null)
      options.onDone?.()
      const said = text(answer.result) ?? text(action.done?.result)
      const toastText = text(answer.toast) ?? text(action.done?.toast)
      const to = adminAddress(text(answer.redirect) ?? action.done?.redirect)
      if (said) report({ tone: 'success', message: said, lasts: 'brief' })
      else if (!toastText && !to) report({ tone: 'success', message: t('ui.action.done'), lasts: 'brief' })
      else clear()
      if (toastText) toast({ tone: 'success', title: toastText, lang: locale })
      if (to) router.push(to)
      else if (action.done?.refresh) {
        if (scope) scope.refresh()
        else startTransition(() => router.refresh())
      }
    }
    const reveal = revealOf(answer.reveal)
    // A secret shown once takes the dialog's place, and nothing else happens until it is closed.
    if (reveal && !text(answer.redirect)) setStep({ kind: 'reveal', reveal, finish })
    else finish()
  }

  async function send(answer?: StepUpAnswer) {
    setPending(true)
    setProblem(null)
    if (!stepNow.current) report({ tone: 'pending', message: t('ui.action.working') })
    const why = reasonSent.current
    const body: Record<string, Json> = {
      ...(options.body ? options.body() : (action.body ?? {})),
      ...(why ? { reason: why } : {}),
      ...(answer ? { stepUp: stepUpJson(answer) } : {}),
    }
    const { status, data } = await postJson(action.route, body)
    setPending(false)
    if (status >= 200 && status < 300) return succeed(data)
    const open = stepNow.current
    if (status === 428) {
      clear()
      const asked = (data.stepUp ?? {}) as { reasons?: unknown; wrong?: unknown }
      const reasons = Array.isArray(asked.reasons) && asked.reasons.every((item) => typeof item === 'string') ? (asked.reasons as string[]) : (action.stepUp?.reasons ?? [action.label])
      setStep({ kind: 'password', reasons, wrong: asked.wrong === true })
      return
    }
    if (status === 429 && open?.kind === 'password') {
      setStep({ ...open, wrong: false, problem: errorText(data) ?? t('ui.stepUp.tooMany') })
      return
    }
    const said = status === 0 ? t('ui.action.unreachable') : status === 401 ? t('ui.action.sessionEnded') : (errorText(data) ?? t('ui.form.answered', { status }))
    // A dialog that is open keeps the words inside it, and stays open.
    if (open?.kind === 'password') {
      setStep({ ...open, wrong: false, problem: said })
      return
    }
    if (open) {
      setProblem({ text: said, session: status === 401 })
      return
    }
    report({ tone: 'danger', message: said, lasts: 'until-next', link: status === 401 ? { label: t('ui.form.signIn'), href: setup.signInPath, external: true } : undefined })
    scope?.failed({ label: action.label, subject: options.subject, message: said })
  }

  function start() {
    if (action.disabledReason || pending || step) return
    if (scope?.selecting && !options.forSelection) return
    setProblem(null)
    setTyped('')
    setReason('')
    setReasonError(false)
    reasonSent.current = null
    if (confirm || action.reason) setStep({ kind: 'confirm' })
    else if (action.stepUp) setStep({ kind: 'password', reasons: action.stepUp.reasons })
    else void send()
  }

  const needs = confirm?.typeToConfirm?.trim()
  const matched = !needs || typed.trim() === needs

  function confirmed() {
    if (pending || !matched) return
    const why = reason.trim()
    if (action.reason?.required && why === '') {
      setReasonError(true)
      return
    }
    reasonSent.current = why || null
    // The confirm and the reason first, then the password, then one post with all of them.
    if (action.stepUp) setStep({ kind: 'password', reasons: action.stepUp.reasons })
    else void send()
  }

  let dialog: React.ReactNode = null
  if (step?.kind === 'reveal') dialog = <SecretReveal {...step.reveal} onDone={step.finish} />
  else if (step?.kind === 'password')
    dialog = (
      <StepUpDialog
        reasons={step.reasons}
        confirmLabel={confirm?.confirmLabel ?? action.label}
        wrong={step.wrong}
        problem={step.problem}
        pending={pending}
        onConfirm={(answer) => void send(answer)}
        onCancel={() => {
          if (!pending) close()
        }}
      />
    )
  else if (step?.kind === 'confirm')
    dialog = (
      <ConfirmStep
        title={confirm?.title ?? action.label}
        body={confirm?.body}
        impact={confirm?.impact}
        confirmLabel={confirm?.confirmLabel ?? action.label}
        pendingLabel={confirm?.pendingLabel}
        danger={(confirm?.tone ?? action.tone) === 'danger'}
        typeToConfirm={needs}
        typed={typed}
        onType={setTyped}
        matched={matched}
        reason={action.reason}
        reasonText={reason}
        reasonError={reasonError}
        onReason={(value) => {
          setReason(value)
          if (reasonError) setReasonError(false)
        }}
        pending={pending}
        problem={problem?.text ?? null}
        signInPath={problem?.session ? setup.signInPath : undefined}
        onConfirm={confirmed}
        onCancel={() => {
          if (!pending) close()
        }}
      />
    )

  /** ownsResult: no Menu around it takes its results, so the control shows them beside itself. */
  return { start, pending, open: step !== null, dialog, result: local.result, ownsResult: target === null }
}

/** The object's own name in its code chip, the same in every language: "Type <code>API</code> to confirm". */
const nameChip = (chunks: React.ReactNode) => (
  <code translate="no" className={type.code}>
    {chunks}
  </code>
)

type ConfirmStepProps = {
  title: string
  body?: React.ReactNode
  impact?: string[]
  confirmLabel: string
  pendingLabel?: string
  danger: boolean
  typeToConfirm?: string
  typed: string
  onType: (value: string) => void
  matched: boolean
  reason?: { label: string; required?: boolean }
  reasonText: string
  reasonError: boolean
  onReason: (value: string) => void
  pending: boolean
  problem: string | null
  signInPath?: string
  onConfirm: () => void
  onCancel: () => void
}

/**
 * The confirm (the admin UI spec, 4.39): a question naming the object, the
 * consequence and whether it can be undone, who it affects, and the button
 * that repeats the action. For a danger action the button is the danger
 * fill and focus starts on Cancel, the safe choice. Type to confirm keeps
 * the button off until the name is typed exactly, spaces at the ends aside
 * and letter case kept; pasting is allowed, and Enter confirms once it
 * matches. While it runs, Cancel and Escape wait; a failure is said inside
 * it, and it stays open.
 */
function ConfirmStep({
  title,
  body,
  impact,
  confirmLabel,
  pendingLabel,
  danger,
  typeToConfirm,
  typed,
  onType,
  matched,
  reason,
  reasonText,
  reasonError,
  onReason,
  pending,
  problem,
  signInPath,
  onConfirm,
  onCancel,
}: ConfirmStepProps) {
  const { t } = useAdminText()
  const made = useId()
  const ids = { cancel: `${made}-cancel`, confirm: `${made}-confirm`, typed: `${made}-typed`, reason: `${made}-reason`, body: `${made}-body`, impact: `${made}-impact` }
  const describedBy = [body ? ids.body : null, impact && impact.length > 0 ? ids.impact : null].filter(Boolean).join(' ') || undefined
  const first = danger ? ids.cancel : typeToConfirm ? ids.typed : reason ? ids.reason : ids.confirm
  return (
    <Modal
      title={title}
      role="alertdialog"
      size="sm"
      layer="second"
      describedBy={describedBy}
      initialFocus={first}
      onClose={() => onCancel()}
      footer={
        <>
          <Button id={ids.cancel} onClick={onCancel} disabled={pending}>
            {t('ui.dialog.cancel')}
          </Button>
          <Button id={ids.confirm} variant={danger ? 'danger' : 'primary'} pending={pending} pendingLabel={pendingLabel} disabled={!matched} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </>
      }
    >
      <div className="flex flex-col gap-4">
        {problem && (
          <AlertBox
            tone="danger"
            live="assertive"
            prefix={t('ui.tone.danger')}
            actions={
              signInPath ? (
                <Button size="sm" href={signInPath} external>
                  {t('ui.form.signIn')}
                </Button>
              ) : undefined
            }
          >
            {problem}
          </AlertBox>
        )}
        {body !== undefined && body !== null && body !== '' && (
          <div id={ids.body} className="text-sm text-pretty text-foreground">
            {body}
          </div>
        )}
        {impact && impact.length > 0 && (
          <ul id={ids.impact} className="flex list-disc flex-col gap-1 pl-5 text-sm text-pretty text-muted-foreground">
            {impact.map((line) => (
              <li key={line} className="break-words">
                {line}
              </li>
            ))}
          </ul>
        )}
        {reason && (
          <div className="flex flex-col">
            <label htmlFor={ids.reason} className={type.label}>
              {reason.label}
              {!reason.required && <span className="font-normal text-muted-foreground"> {t('ui.optional')}</span>}
            </label>
            {reasonError && (
              <p id={`${ids.reason}-error`} className="mt-1 text-sm font-medium text-danger">
                <span className="sr-only">{t('ui.errorPrefix')} </span>
                {t('ui.check.required')}
              </p>
            )}
            <textarea
              id={ids.reason}
              rows={3}
              value={reasonText}
              aria-invalid={reasonError || undefined}
              aria-describedby={reasonError ? `${ids.reason}-error` : undefined}
              onChange={(event) => onReason(event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' && (event.ctrlKey || event.metaKey)) {
                  event.preventDefault()
                  onConfirm()
                }
              }}
              className="mt-2 block min-h-[calc(3lh+1rem+2px)] w-full resize-y rounded-md border border-input bg-field px-3 py-2 text-base text-foreground focus-visible:border-ring sm:pointer-fine:text-sm"
            />
          </div>
        )}
        {typeToConfirm && (
          <div className="flex flex-col">
            <label htmlFor={ids.typed} className={cn(type.label, 'text-pretty')}>
              {t.rich('ui.confirm.type', { name: typeToConfirm, code: nameChip })}
            </label>
            <input
              id={ids.typed}
              value={typed}
              autoComplete="off"
              autoCapitalize="off"
              autoCorrect="off"
              spellCheck={false}
              translate="no"
              onChange={(event) => onType(event.currentTarget.value)}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault()
                  if (matched) onConfirm()
                }
              }}
              className="mt-2 block min-h-10 w-full rounded-md border border-input bg-field px-3 py-2 font-mono text-base text-foreground placeholder:text-subtle-foreground focus-visible:border-ring pointer-coarse:min-h-11 sm:pointer-fine:text-sm"
            />
          </div>
        )}
      </div>
    </Modal>
  )
}
