'use client'

import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useId, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { cn } from '../../../lib/cn'
import { useAdminSetup } from '../../components/admin-setup'
import { useAdminText } from '../../components/admin-text'
import { AlertBox } from '../alert-box'
import { Button } from '../button'
import { InlineResultSlot } from '../inline-result'
import { Modal } from '../modal'
import { revealTarget } from '../reveal-target'
import { problemOfName, type Problem } from './checks'
import { FormContext, useFormApi, type FormApi } from './context'
import { errorText, postJson } from './post'
import { StepUpDialog, stepUpJson, type StepUpAnswer } from './step-up-dialog'
import type { AdminRoute, FormAnswer, Json, RestartHow } from './types'
import { changedNames, controlsIn, kindsIn, readValues, writeValue } from './values'

export type FormProps = {
  /** The route that saves it: a kit or app route that calls signedInPost. */
  action: AdminRoute
  /** What the server rendered, by name, to count unsaved changes against. A name left out counts from what its control first holds. */
  initialValues?: Record<string, Json>
  /** The record's version, sent back with each save: the route answers 409 if someone saved first. */
  version?: string
  /** The sticky SaveBar: settings and long edit pages. */
  saveBar?: boolean
  /** Without a save bar, the primary button at the form's end: "Add monitor". */
  submitLabel?: string
  /** After a save: draw the page again from the server, or go to another admin page. */
  onDone?: { refresh: true } | { redirect: string }
  /** Asks before unsaved changes are lost. On with a save bar. */
  warnOnLeave?: boolean
  /** When the route takes more than 4 KB. */
  maxBytes?: number
  /** The form's name, when a page has more than one. */
  label?: string
  /** How the app restarts, for a setting's restart sentence. The app's own, from the admin's layout, unless given. */
  restartHow?: RestartHow
  /** The password asked again: password-and-code where accounts sign in with a second step; noNotice when no notice can be sent, and why. */
  stepUp?: { kind?: 'password' | 'password-and-code'; noNotice?: string }
  id?: string
  className?: string
  children: React.ReactNode
}

type Phase = 'idle' | 'saving' | 'saved' | 'failed'

type Alert = { tone: 'warning' | 'danger'; title: string; body?: string; kind: 'conflict' | 'session' | 'other' }

type SummaryItem = { name: string; label: string; message: string; target: string }

type Asking = { reasons: string[]; kind?: 'password' | 'password-and-code'; wrong?: boolean; problem?: string }

type Verifying = { sentTo: string; expiresAt?: string; route: AdminRoute; wrong?: boolean; expired?: boolean }

const isRecord = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === 'object' && !Array.isArray(value)

/** The field a part of the page belongs to, by the name on its frame. */
const fieldOf = (element: EventTarget | null): string | null => (element instanceof Element ? (element.closest('[data-field]')?.getAttribute('data-field') ?? null) : null)

/** True for a link the leave guard asks about: one that leaves this page for another inside the app, in this tab. */
function guardedLink(event: MouseEvent): HTMLAnchorElement | null {
  if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return null
  const link = event.target instanceof Element ? event.target.closest('a[href]') : null
  if (!(link instanceof HTMLAnchorElement)) return null
  if (link.hasAttribute('download') || (link.target && link.target !== '_self')) return null
  const to = new URL(link.href, window.location.href)
  if (to.origin !== window.location.origin) return null
  // Only the anchor changes: the page stays, and so does the work on it.
  if (to.pathname === window.location.pathname && to.search === window.location.search && to.hash !== '') return null
  return link
}

/**
 * The one way fields become a JSON POST (the admin UI spec, 4.11), with
 * unsaved changes counted, errors shown and the owner's work kept.
 *
 * It reads its values from its own elements (data-kind and a name on each
 * control), so its fields stay server-rendered children and nothing has
 * to register. A field is checked when it is left after a change, every
 * field on Save, and an error clears the moment its rule is met; a failed
 * check shows the ErrorSummary and moves focus to it. A change to a field
 * that needs the password (data-step-up) asks for it first. Then one POST
 * of { values, version?, stepUp? } to the route, while the fields stay
 * editable and a second save waits for the first. Ctrl or Cmd + S saves.
 *
 * What the route answers decides what the form does: 200 saves (the
 * values become the form's own, "Saved" for 2 seconds, anything not live
 * yet stays under the form), 202 asks for the code a new login was sent,
 * 428 asks for the password, 422 marks the fields (a together error marks
 * each field it names), 409 says someone saved first, 401 says the session
 * ran out. Whatever happens, what was typed stays.
 *
 * With saveBar, the sticky SaveBar shows while there are changes, and the
 * leave guard asks before they are lost: the browser's own question for a
 * reload or a closed tab, the kit's for a link inside the app.
 */
export function Form({
  action,
  initialValues = {},
  version,
  saveBar = false,
  submitLabel,
  onDone,
  warnOnLeave,
  maxBytes = 4096,
  label,
  restartHow,
  stepUp,
  id,
  className,
  children,
}: FormProps) {
  const { t } = useAdminText()
  const setup = useAdminSetup()
  const router = useRouter()
  const made = useId()
  const formId = id ?? `${made}-form`
  const form = useRef<HTMLFormElement>(null)
  const summaryRef = useRef<HTMLElement>(null)
  const alertRef = useRef<HTMLDivElement>(null)
  const baseline = useRef<Record<string, Json>>({ ...initialValues })
  const current = useRef<Record<string, Json>>({})
  const versionRef = useRef(version)
  const touched = useRef(new Set<string>())
  const together = useRef<{ fields: string[]; message: string }[]>([])
  const listeners = useRef(new Set<() => void>())
  const resetListeners = useRef(new Set<(values: Readonly<Record<string, Json>>) => void>())
  const savedListeners = useRef(new Set<(sent: Readonly<Record<string, Json>>) => void>())
  const saving = useRef(false)
  const queued = useRef(false)
  const leaving = useRef(false)

  const [errors, setErrors] = useState<Record<string, string | null>>({})
  const [summary, setSummary] = useState<SummaryItem[] | null>(null)
  const [changed, setChanged] = useState(0)
  const [phase, setPhase] = useState<Phase>('idle')
  const [savedMessage, setSavedMessage] = useState<string | null>(null)
  const [alert, setAlert] = useState<Alert | null>(null)
  const [later, setLater] = useState<string | null>(null)
  const [asking, setAsking] = useState<Asking | null>(null)
  const askingNow = useRef<Asking | null>(null)
  useLayoutEffect(() => {
    askingNow.current = asking
  }, [asking])
  const [verifying, setVerifying] = useState<Verifying | null>(null)
  const [leaveTo, setLeaveTo] = useState<string | null>(null)
  const [focusSummary, setFocusSummary] = useState(0)
  const [focusAlert, setFocusAlert] = useState(0)

  const message = useCallback(
    (problem: Problem) => ('text' in problem ? problem.text : t(`ui.check.${problem.key}`, problem.values as Record<string, number>)),
    [t],
  )

  /** Reads every value again, counts what changed, and tells whoever listens. */
  const recount = useCallback(() => {
    const element = form.current
    if (!element) return
    current.current = readValues(element)
    setChanged(changedNames(kindsIn(element), baseline.current, current.current).length)
    for (const listener of listeners.current) listener()
  }, [])

  // Where the count starts: what the server rendered, and for a name it did not give, what its control holds now.
  useLayoutEffect(() => {
    const element = form.current
    if (!element) return
    const now = readValues(element)
    for (const [name, value] of Object.entries(now)) {
      if (!Object.hasOwn(baseline.current, name) && controlsIn(element).find((control) => control.name === name)?.getAttribute('data-kind') !== 'secret') baseline.current[name] = value
    }
    recount()
  }, [recount])

  /** A field's verdict now: its first problem, or null. */
  const verdictOf = useCallback(
    (name: string): string | null => {
      const element = form.current
      if (!element) return null
      const problem = problemOfName(element, name)
      return problem ? message(problem) : null
    },
    [message],
  )

  /** Every field's problems, in the order of the page, for Save. */
  const checkAll = useCallback((): { verdicts: Record<string, string | null>; items: SummaryItem[] } => {
    const element = form.current
    const verdicts: Record<string, string | null> = {}
    const items: SummaryItem[] = []
    if (!element) return { verdicts, items }
    for (const frame of element.querySelectorAll<HTMLElement>('[data-field]')) {
      const name = frame.getAttribute('data-field')
      if (!name || Object.hasOwn(verdicts, name) || frame.closest('[hidden], [inert], [data-locked]')) continue
      const said = verdictOf(name)
      verdicts[name] = said
      if (said) items.push({ name, label: frame.getAttribute('data-label') ?? name, message: said, target: frame.getAttribute('data-control-id') ?? '' })
    }
    return { verdicts, items }
  }, [verdictOf])

  const labelOf = useCallback((name: string) => {
    const frame = form.current?.querySelector(`[data-field="${CSS.escape(name)}"]`)
    return { label: frame?.getAttribute('data-label') ?? name, target: frame?.getAttribute('data-control-id') ?? '' }
  }, [])


  useEffect(() => {
    if (focusSummary) summaryRef.current?.focus()
  }, [focusSummary])
  useEffect(() => {
    if (focusAlert) alertRef.current?.focus()
  }, [focusAlert])

  // "Saved" shows for 2 seconds, then the bar goes.
  useEffect(() => {
    if (phase !== 'saved') return
    const timer = setTimeout(() => setPhase('idle'), 2000)
    return () => clearTimeout(timer)
  }, [phase])

  /** Puts values back into every control: the native ones here, the ones that keep their own state through their listeners. */
  const putBack = useCallback(
    (values: Record<string, Json>) => {
      const element = form.current
      if (!element) return
      for (const control of controlsIn(element)) if (Object.hasOwn(values, control.name)) writeValue(control, values[control.name])
      for (const listener of resetListeners.current) listener(values)
      recount()
    },
    [recount],
  )

  function discard() {
    putBack(baseline.current)
    setErrors({})
    setSummary(null)
    setAlert(null)
    setPhase('idle')
    touched.current.clear()
    together.current = []
  }

  function fail(next: Alert) {
    setAlert(next)
    setPhase('failed')
    setFocusAlert((count) => count + 1)
  }

  async function submit(extra: { stepUp?: StepUpAnswer } = {}) {
    const element = form.current
    if (!element) return
    if (saving.current) {
      queued.current = true
      return
    }
    const { verdicts, items } = checkAll()
    setErrors(verdicts)
    if (items.length > 0) {
      setSummary(items)
      setPhase('failed')
      setAlert(null)
      setFocusSummary((count) => count + 1)
      return
    }
    setSummary(null)
    const values = readValues(element)
    const changedNow = changedNames(kindsIn(element), baseline.current, values)
    const needsPassword = changedNow.filter((name) => element.querySelector(`[name="${CSS.escape(name)}"][data-step-up]`) !== null)
    if (needsPassword.length > 0 && !extra.stepUp) {
      setAsking({ reasons: needsPassword.map((name) => labelOf(name).label), kind: stepUp?.kind })
      return
    }
    const body: Record<string, Json> = { values }
    if (versionRef.current !== undefined) body.version = versionRef.current
    if (extra.stepUp) body.stepUp = stepUpJson(extra.stepUp)
    if (new TextEncoder().encode(JSON.stringify(body)).length > maxBytes) {
      fail({ tone: 'danger', title: t('ui.form.notSaved'), body: t('ui.form.tooLarge'), kind: 'other' })
      return
    }
    saving.current = true
    setPhase('saving')
    setAlert(null)
    let answered: { status: number; data: Record<string, unknown> }
    try {
      answered = await postJson(action, body)
    } finally {
      saving.current = false
    }
    handle(answered.status, answered.data as FormAnswer, values)
  }

  function saved(values: Record<string, Json>, data: FormAnswer) {
    const kept = isRecord(data.values) ? { ...values, ...data.values } : values
    if (typeof data.version === 'string') versionRef.current = data.version
    baseline.current = { ...baseline.current, ...kept }
    for (const name of Object.keys(kept)) if (isRecord(kept[name]) && ('set' in (kept[name] as object) || 'clear' in (kept[name] as object))) delete baseline.current[name]
    // The server's own values first, then each control that keeps state hears what went through.
    if (isRecord(data.values)) putBack(baseline.current)
    for (const listener of savedListeners.current) listener(values)
    recount()
    setErrors({})
    setSummary(null)
    setAlert(null)
    setAsking(null)
    setVerifying(null)
    touched.current.clear()
    together.current = []
    setSavedMessage(typeof data.message === 'string' && data.message ? data.message : null)
    const notice = typeof data.notice === 'string' && data.notice ? t('ui.stepUp.notice', { where: data.notice }) : null
    const lines = [typeof data.appliesLater === 'string' ? data.appliesLater : null, notice].filter(Boolean)
    setLater(lines.length > 0 ? lines.join(' ') : null)
    setPhase('saved')
    if (queued.current) {
      queued.current = false
      void submit()
      return
    }
    if (onDone && 'redirect' in onDone) router.push(onDone.redirect)
    else if (onDone) router.refresh()
  }

  function handle(status: number, data: FormAnswer, values: Record<string, Json>) {
    if (status >= 200 && status < 300 && status !== 202) {
      saved(values, data)
      return
    }
    queued.current = false
    if (status === 202 && data.verify?.route) {
      setAsking(null)
      setPhase('idle')
      setVerifying({ sentTo: data.verify.sentTo ?? '', expiresAt: data.verify.expiresAt, route: data.verify.route })
      return
    }
    if (status === 428) {
      setPhase('idle')
      setAsking((was) => ({
        reasons: data.stepUp?.reasons?.length ? data.stepUp.reasons : (was?.reasons ?? []),
        kind: data.stepUp?.kind ?? was?.kind ?? stepUp?.kind,
        wrong: data.stepUp?.wrong === true,
      }))
      return
    }
    const open = askingNow.current
    if (status === 429 && open) {
      setPhase('idle')
      setAsking({ ...open, wrong: false, problem: errorText(data as Record<string, unknown>) ?? t('ui.stepUp.tooMany') })
      return
    }
    setAsking(null)
    setVerifying(null)
    if (status === 422) {
      const next: Record<string, string | null> = {}
      const items: SummaryItem[] = []
      if (isRecord(data.errors)) {
        for (const [name, said] of Object.entries(data.errors)) {
          if (typeof said !== 'string') continue
          next[name] = said
          items.push({ name, message: said, ...labelOf(name) })
        }
      }
      together.current = []
      for (const group of Array.isArray(data.together) ? data.together : []) {
        if (!Array.isArray(group.fields) || typeof group.message !== 'string' || group.fields.length === 0) continue
        together.current.push(group)
        for (const name of group.fields) next[name] = group.message
        items.push({ name: group.fields[0], message: group.message, ...labelOf(group.fields[0]) })
      }
      // The order of the page, with each together error listed once.
      const order = [...(form.current?.querySelectorAll('[data-field]') ?? [])].map((frame) => frame.getAttribute('data-field'))
      items.sort((a, b) => order.indexOf(a.name) - order.indexOf(b.name))
      setErrors(next)
      if (items.length > 0) {
        setSummary(items)
        setPhase('failed')
        setAlert(typeof data.message === 'string' ? { tone: 'danger', title: t('ui.form.notSaved'), body: data.message, kind: 'other' } : null)
        setFocusSummary((count) => count + 1)
        return
      }
      fail({ tone: 'danger', title: t('ui.form.notSaved'), body: typeof data.message === 'string' ? data.message : (errorText(data as Record<string, unknown>) ?? t('ui.form.answered', { status })), kind: 'other' })
      return
    }
    if (status === 409) {
      fail({ tone: 'warning', title: t('ui.form.conflict'), body: t('ui.form.conflictBody'), kind: 'conflict' })
      return
    }
    if (status === 401) {
      fail({ tone: 'warning', title: t('ui.form.sessionEnded'), kind: 'session' })
      return
    }
    if (status === 0) {
      fail({ tone: 'danger', title: t('ui.form.notSaved'), body: t('ui.form.unreachable'), kind: 'other' })
      return
    }
    fail({ tone: 'danger', title: t('ui.form.notSaved'), body: errorText(data as Record<string, unknown>) ?? t('ui.form.answered', { status }), kind: 'other' })
  }

  async function sendCode(body: Record<string, Json>) {
    if (!verifying) return
    const values = readValues(form.current ?? document)
    setPhase('saving')
    const { status, data } = await postJson(verifying.route, body)
    const answer = data as FormAnswer
    if (status >= 200 && status < 300 && body.code !== undefined) {
      saved(values, answer)
      return
    }
    setPhase('idle')
    if (body.resend) {
      if (status >= 200 && status < 300 && answer.verify) setVerifying({ ...verifying, expiresAt: answer.verify.expiresAt ?? verifying.expiresAt, wrong: false, expired: false })
      return
    }
    if (answer.verify?.wrong || status === 422) setVerifying({ ...verifying, wrong: true, expired: false })
    else if (answer.verify?.expired || status === 410) setVerifying({ ...verifying, wrong: false, expired: true })
    else {
      setVerifying(null)
      handle(status, answer, values)
    }
  }

  // The listeners below are added once and always call the latest save.
  const latest = useRef(submit)
  useLayoutEffect(() => {
    latest.current = submit
  })

  // The form's own events, on its own element: what is typed, what is left, Save and Ctrl or Cmd + S.
  useEffect(() => {
    const element = form.current
    if (!element) return
    const onInput = (event: Event) => {
      const name = fieldOf(event.target)
      if (name) {
        touched.current.add(name)
        // An error that came from the server, across several fields, goes once any of them changes.
        const groups = together.current.filter((group) => group.fields.includes(name))
        if (groups.length > 0) {
          together.current = together.current.filter((group) => !groups.includes(group))
          setErrors((was) => {
            const next = { ...was }
            for (const group of groups) for (const field of group.fields) next[field] = null
            return next
          })
        }
      }
      recount()
      if (name) {
        setErrors((was) => {
          if (!was[name]) return was
          return { ...was, [name]: verdictOf(name) }
        })
      }
    }
    const onLeave = (event: FocusEvent) => {
      const name = fieldOf(event.target)
      if (!name || !touched.current.has(name)) return
      // After the field's own handlers, so a control that settles as it is left (a Combobox) is checked as it settled.
      setTimeout(() => {
        const active = document.activeElement
        if (active && fieldOf(active) === name && element.contains(active)) return
        touched.current.delete(name)
        setErrors((was) => ({ ...was, [name]: verdictOf(name) }))
      }, 0)
    }
    const onSubmit = (event: SubmitEvent) => {
      event.preventDefault()
      void latest.current()
    }
    const onKey = (event: KeyboardEvent) => {
      // With Shift it is the browser's own screenshot shortcut.
      if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === 's') {
        event.preventDefault()
        void latest.current()
      }
    }
    element.addEventListener('input', onInput)
    element.addEventListener('change', onInput)
    element.addEventListener('focusout', onLeave)
    element.addEventListener('submit', onSubmit)
    element.addEventListener('keydown', onKey)
    return () => {
      element.removeEventListener('input', onInput)
      element.removeEventListener('change', onInput)
      element.removeEventListener('focusout', onLeave)
      element.removeEventListener('submit', onSubmit)
      element.removeEventListener('keydown', onKey)
    }
  }, [recount, verdictOf])

  // The leave guard: the browser's question for a reload or a closed tab, the kit's for a link inside the app.
  const guard = (warnOnLeave ?? saveBar) && changed > 0
  useEffect(() => {
    if (!guard) return
    const beforeUnload = (event: BeforeUnloadEvent) => {
      if (leaving.current) return
      event.preventDefault()
      event.returnValue = ''
    }
    const onClick = (event: MouseEvent) => {
      const link = guardedLink(event)
      if (!link || leaving.current) return
      event.preventDefault()
      event.stopPropagation()
      setLeaveTo(link.href)
    }
    window.addEventListener('beforeunload', beforeUnload)
    document.addEventListener('click', onClick, true)
    return () => {
      window.removeEventListener('beforeunload', beforeUnload)
      document.removeEventListener('click', onClick, true)
    }
  }, [guard])

  // The bar rides above the on-screen keyboard on iOS: the height it covers, through the CSSOM.
  useEffect(() => {
    if (!saveBar || typeof window.visualViewport === 'undefined' || window.visualViewport === null) return
    const view = window.visualViewport
    const root = document.documentElement
    const place = () => root.style.setProperty('--admin-keyboard', `${Math.max(0, Math.round(window.innerHeight - view.height - view.offsetTop))}px`)
    view.addEventListener('resize', place)
    view.addEventListener('scroll', place)
    return () => {
      view.removeEventListener('resize', place)
      view.removeEventListener('scroll', place)
      root.style.removeProperty('--admin-keyboard')
    }
  }, [saveBar])

  const api = useMemo<FormApi>(
    () => ({
      errors,
      pending: phase === 'saving',
      changed,
      phase,
      failure: alert ? (alert.body ?? alert.title) : null,
      restartHow: restartHow ?? setup.restartHow,
      notify: recount,
      values: () => current.current,
      initial: (name) => baseline.current[name],
      subscribe: (listener) => {
        listeners.current.add(listener)
        return () => listeners.current.delete(listener)
      },
      onReset: (listener) => {
        resetListeners.current.add(listener)
        return () => resetListeners.current.delete(listener)
      },
      onSaved: (listener) => {
        savedListeners.current.add(listener)
        return () => savedListeners.current.delete(listener)
      },
    }),
    [errors, phase, changed, alert, restartHow, setup.restartHow, recount],
  )

  // The summary keeps to what is still wrong, and goes once nothing is.
  const listed = summary ? summary.filter((item) => errors[item.name]).map((item) => ({ ...item, message: errors[item.name] ?? item.message })) : []
  const problems = listed.length
  const barShown = saveBar && (changed > 0 || phase === 'saving' || phase === 'saved')
  const status =
    phase === 'saving'
      ? t('ui.form.saving')
      : // "Saved" only while nothing has changed since: a new change says so at once.
        phase === 'saved' && changed === 0
        ? (savedMessage ?? t('ui.form.saved'))
        : phase === 'failed' && problems > 0
          ? null
          : // Not saved while the server's reason stands; once the owner has put every field right, the count again.
            phase === 'failed' && alert !== null
            ? t('ui.form.notSaved')
            : changed > 0
              ? t('ui.form.unsaved', { count: changed })
              : ''

  return (
    <FormContext value={api}>
      <form
        ref={form}
        id={formId}
        method="post"
        action={action}
        noValidate
        aria-label={label}
        // How many changes are not saved, for a Dialog or Drawer around it that asks before they are lost.
        data-unsaved={changed > 0 ? changed : undefined}
        className={cn('flex min-w-0 flex-col gap-6', className)}
      >
        {problems > 0 && (
          <section
            ref={summaryRef}
            id={`${formId}-summary`}
            tabIndex={-1}
            aria-labelledby={`${formId}-summary-title`}
            className="rounded-md border border-danger/40 bg-danger/8 px-4 py-3 text-sm outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
          >
            <h2 id={`${formId}-summary-title`} className="font-semibold text-danger">
              <span className="sr-only">{t('ui.tone.danger')} </span>
              {t('ui.form.problems', { count: problems })}
            </h2>
            <ul className="mt-2 flex flex-col gap-1.5">
              {listed.map((item) => (
                <li key={item.name}>
                  <a
                    href={`#${item.target}`}
                    onClick={(event) => {
                      event.preventDefault()
                      const target = item.target ? document.getElementById(item.target) : null
                      // A field in a hidden tab panel or folded details is shown first.
                      revealTarget(target, { preventScroll: true })
                      const frame = target?.closest('[data-field]')
                      ;(frame?.querySelector('label, legend, p') ?? target)?.scrollIntoView?.({ block: 'center' })
                    }}
                    className="text-foreground underline decoration-danger/60 underline-offset-2 hover:decoration-current"
                  >
                    {t('ui.form.problem', { label: item.label, message: item.message })}
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
        {alert && (
          <div ref={alertRef} tabIndex={-1} className="rounded-md outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
            <AlertBox
              tone={alert.tone}
              live="assertive"
              prefix={t(`ui.tone.${alert.tone}`)}
              title={alert.title}
              actions={
                alert.kind === 'conflict' ? (
                  <Button size="sm" icon="refresh-cw" onClick={() => window.location.reload()}>
                    {t('ui.form.reload')}
                  </Button>
                ) : alert.kind === 'session' ? (
                  <Button size="sm" href={setup.signInPath} external>
                    {t('ui.form.signIn')}
                  </Button>
                ) : undefined
              }
            >
              {alert.body}
            </AlertBox>
          </div>
        )}
        {children}
        {later && (
          <InlineResultSlot id={`${formId}-later`} result={{ tone: 'info', message: later, lasts: 'until-next' }} />
        )}
        {saveBar ? (
          <section
            aria-label={t('ui.form.region')}
            hidden={!barShown}
            className="admin-bottom-bar sticky z-30 flex flex-wrap items-center justify-between gap-x-4 gap-y-3 rounded-2xl border bg-popover px-4 py-3 text-popover-foreground shadow-raised print:hidden"
          >
            {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an explicit status role is announced more reliably across screen readers than <output>'s implicit one */}
            <p role="status" className="min-w-0 text-sm text-pretty">
              {status}
              {phase === 'failed' && problems > 0 && (
                <a href={`#${formId}-summary`} onClick={(event) => {
                  event.preventDefault()
                  summaryRef.current?.focus()
                }} className="text-danger underline underline-offset-2">
                  {t('ui.form.notSavedFix', { count: problems })}
                </a>
              )}
            </p>
            <div className="flex w-full flex-wrap-reverse gap-2 sm:w-auto sm:flex-nowrap">
              <Button onClick={discard} disabled={phase === 'saving'} className="min-w-[min(max-content,100%)] grow sm:grow-0">
                {t('ui.form.discard')}
              </Button>
              <Button type="submit" variant="primary" pending={phase === 'saving'} pendingLabel={t('ui.form.saving')} className="min-w-[min(max-content,100%)] grow sm:grow-0">
                {t('ui.form.save')}
              </Button>
            </div>
          </section>
        ) : submitLabel ? (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-2">
            <Button type="submit" variant="primary" pending={phase === 'saving'} pendingLabel={t('ui.form.saving')}>
              {submitLabel}
            </Button>
            {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an explicit status role is announced more reliably across screen readers than <output>'s implicit one */}
            <p role="status" className="text-sm text-muted-foreground">
              {phase === 'saving' || phase === 'saved' ? status : ''}
            </p>
          </div>
        ) : null}
      </form>
      {asking && (
        <StepUpDialog
          reasons={asking.reasons}
          confirmLabel={submitLabel ?? t('ui.form.save')}
          kind={asking.kind ?? stepUp?.kind}
          wrong={asking.wrong}
          problem={asking.problem}
          noNotice={stepUp?.noNotice}
          pending={phase === 'saving'}
          onConfirm={(answer) => void submit({ stepUp: answer })}
          onCancel={() => {
            setAsking(null)
            setPhase('idle')
          }}
        />
      )}
      {verifying && (
        <StepUpDialog
          reasons={[]}
          confirmLabel={submitLabel ?? t('ui.form.save')}
          pending={phase === 'saving'}
          onConfirm={() => {}}
          onCancel={() => {
            setVerifying(null)
            setPhase('idle')
          }}
          verify={{
            sentTo: verifying.sentTo,
            expiresAt: verifying.expiresAt,
            wrong: verifying.wrong,
            expired: verifying.expired,
            onCode: (code) => void sendCode({ code }),
            onResend: () => void sendCode({ resend: true }),
          }}
        />
      )}
      {leaveTo && (
        <Modal
          title={t('ui.leave.title')}
          role="alertdialog"
          size="sm"
          onClose={() => setLeaveTo(null)}
          initialFocus={`${formId}-stay`}
          footer={
            // The safe choice first and focused, as Cancel is in every confirm; the way out last, where the confirm goes.
            <>
              <Button id={`${formId}-stay`} onClick={() => setLeaveTo(null)}>
                {t('ui.leave.stay')}
              </Button>
              <Button
                variant="danger-secondary"
                onClick={() => {
                  leaving.current = true
                  const to = leaveTo
                  setLeaveTo(null)
                  const url = new URL(to)
                  router.push(`${url.pathname}${url.search}${url.hash}`)
                }}
              >
                {t('ui.leave.go')}
              </Button>
            </>
          }
        >
          <p className="text-sm text-pretty text-foreground">{t('ui.leave.body', { count: changed })}</p>
        </Modal>
      )}
    </FormContext>
  )
}

/** The form's own primary button, wherever it sits inside the form: a Section's footer, say. It shows the save while it runs. */
export function SubmitButton({ children, pendingLabel, className }: { children: React.ReactNode; pendingLabel?: string; className?: string }) {
  const { t } = useAdminText()
  const pending = useFormApi()?.pending ?? false
  return (
    <Button type="submit" variant="primary" pending={pending} pendingLabel={pendingLabel ?? t('ui.form.saving')} className={className}>
      {children}
    </Button>
  )
}
