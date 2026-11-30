'use client'

import { createContext, useContext, useId, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { cn } from '../../../lib/cn'
import { useAdminText } from '../../components/admin-text'
import type { IconName } from '../../icons'
import { Button } from '../button'
import { InlineResultSlot, type InlineResultValue } from '../inline-result'
import { type } from '../type'
import { useFormApi } from './context'
import { errorText, postJson } from './post'
import { canonical } from './values'
import type { AdminRoute, Json } from './types'

export type TestButtonProps = {
  /** The test route: it sends, connects or checks, and saves nothing. */
  route: AdminRoute
  /** "Send test email", "Check the relay". */
  label: string
  /** The names it tests. Left out, every field of the section it sits in. */
  fields?: readonly string[]
  /** form (the default): the section's values as they are now, saved or not. saved: the saved values only. */
  uses?: 'form' | 'saved'
  /** While it runs: "Sending". */
  pendingLabel?: string
  icon?: IconName
}

type Tested = { result: InlineResultValue; values: Record<string, Json> | null }

type Scope = { tested: Tested | null; setTested: (tested: Tested | null) => void; uses: 'form' | 'saved' }

const ScopeContext = createContext<Scope | null>(null)

/**
 * Holds a test's result where its section shows it: the TestButton sits
 * in the section's header, the result under the header (TestResult), and
 * the two share this. SettingsSection puts it around a section that has a
 * test.
 */
export function TestScope({ uses = 'form', children }: { uses?: 'form' | 'saved'; children: React.ReactNode }) {
  const [tested, setTested] = useState<Tested | null>(null)
  const value = useMemo(() => ({ tested, setTested, uses }), [tested, uses])
  return <ScopeContext value={value}>{children}</ScopeContext>
}

/** The values a test sends: the named ones, else every field inside the element the button sits in. */
function testedValues(all: Readonly<Record<string, Json>>, names: readonly string[] | undefined, within: Element | null): Record<string, Json> {
  const keep = names ?? (within ? [...new Set([...within.querySelectorAll('[name][data-kind]')].map((element) => element.getAttribute('name') ?? ''))] : Object.keys(all))
  const picked: Record<string, Json> = {}
  for (const name of keep) if (Object.hasOwn(all, name)) picked[name] = all[name]
  return picked
}

/** True while the values a test used still are what the form holds. */
function useStillTested(values: Record<string, Json> | null): boolean {
  const form = useFormApi()
  const names = values ? Object.keys(values) : []
  const now = useSyncExternalStore(
    form ? form.subscribe : () => () => {},
    () => (form && values ? canonical(testedValues(form.values(), names, null)) : ''),
    () => '',
  )
  return values === null || form === null || now === canonical(values)
}

/** A test's sentence, what it uses, then its result: under the section's header, or after the button outside one. */
function ResultLines({ tested, uses, id }: { tested: Tested | null; uses: 'form' | 'saved'; id: string }) {
  const { t } = useAdminText()
  const still = useStillTested(tested?.values ?? null)
  const result = tested ? { ...tested.result, note: still ? undefined : t('ui.test.changed') } : null
  return (
    <div className="flex flex-col gap-1.5">
      <p className={type.help}>{uses === 'form' ? t('ui.test.usesForm') : t('ui.test.usesSaved')}</p>
      <InlineResultSlot id={id} result={result} />
    </div>
  )
}

/** Where a section shows its test's result: under its header, until the next test. */
export function TestResult({ className }: { className?: string }) {
  const scope = useContext(ScopeContext)
  const made = useId()
  if (!scope) return null
  return (
    <div className={cn('mb-5', className)}>
      <ResultLines tested={scope.tested} uses={scope.uses} id={`${made}-result`} />
    </div>
  )
}

/**
 * Tests what a section sets (the admin UI spec, 4.25): "Send test email",
 * "Check the relay". It posts the section's values as they are now, saved
 * or not (a secret left as it was is filled in on the server), or with
 * uses="saved" the saved values alone, and saves nothing. The result stays
 * until the next test, in words: what it reached and when, or the plain
 * sentence of what went wrong and the server's own reply in mono. Once a
 * value it used changes, the result says so.
 *
 * The route answers { ok: true, result, detail? }, or a failure with
 * { ok: false, error, detail? }: a 200 when the test ran and what it
 * reached said no, any other status when the route itself failed. It never
 * echoes a value it used, and runs what the remote said back through
 * redactSecrets.
 */
export function TestButton({ route, label, fields, uses: usesProp, pendingLabel, icon = 'send' }: TestButtonProps) {
  const { t } = useAdminText()
  const form = useFormApi()
  const scope = useContext(ScopeContext)
  const made = useId()
  const button = useRef<HTMLButtonElement>(null)
  const [own, setOwn] = useState<Tested | null>(null)
  const [pending, setPending] = useState(false)
  const uses = usesProp ?? scope?.uses ?? (form ? 'form' : 'saved')
  const tested = scope ? scope.tested : own
  const setTested = scope ? scope.setTested : setOwn

  async function run() {
    if (pending) return
    const within = button.current?.closest('section') ?? null
    const values = uses === 'form' && form ? testedValues(form.values(), fields, within) : null
    setPending(true)
    setTested(tested ? { ...tested, result: { tone: 'pending', message: pendingLabel ?? t('ui.test.running') } } : { result: { tone: 'pending', message: pendingLabel ?? t('ui.test.running') }, values: null })
    const { status, data } = await postJson(route, values ? { uses, values } : { uses })
    setPending(false)
    const detail = typeof data.detail === 'string' && data.detail.trim() !== '' ? data.detail.slice(0, 500) : undefined
    const detailLang = typeof data.detailLang === 'string' ? data.detailLang : undefined
    if (status >= 200 && status < 300 && data.ok !== false) {
      setTested({ result: { tone: 'success', message: typeof data.result === 'string' && data.result ? data.result : t('ui.test.passed'), detail, detailLang, lasts: 'until-next' }, values })
      return
    }
    const message = status === 0 ? t('ui.test.unreachable') : status === 401 ? t('ui.test.sessionEnded') : (errorText(data) ?? t('ui.form.answered', { status }))
    setTested({ result: { tone: 'danger', message, detail, detailLang, lasts: 'until-next' }, values })
  }

  const control = (
    // The width of its column on a phone, as the section's one action (6.2).
    <Button ref={button} icon={icon} pending={pending} pendingLabel={pendingLabel ?? t('ui.test.running')} onClick={run} aria-describedby={tested && !scope ? `${made}-result` : undefined} fullWidth="phone">
      {label}
    </Button>
  )
  if (scope) return control
  return (
    <div className="flex flex-col items-start gap-2">
      {control}
      <ResultLines tested={tested} uses={uses} id={`${made}-result`} />
    </div>
  )
}
