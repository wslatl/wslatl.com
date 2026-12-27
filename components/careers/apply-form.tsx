'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { Field, Input } from '@/platform/components/field'
import { buttonClass } from '@/platform/components/button-styles'
import { solve } from '@/lib/careers/proof'

export type ApplyWords = {
  role: string
  rolePlaceholder: string
  name: string
  email: string
  timezone: string
  timezonePlaceholder: string
  timezoneHint: string
  discord: string
  discordHint: string
  experience: string
  experienceHint: string
  why: string
  whyHint: string
  submit: string
  sending: string
  sentTitle: string
  sentBody: string
  needsScript: string
  errors: {
    required: string
    tooLong: string
    email: string
    choice: string
    summary: string
    busy: string
    closed: string
    refused: string
    expired: string
    network: string
    /** After a post without script the server refused: no field can be marked. */
    checkAgain: string
  }
}

type FieldName = 'roleId' | 'name' | 'email' | 'timezone' | 'discord' | 'experience' | 'why'
type FieldError = 'required' | 'tooLong' | 'email' | 'choice'
type Problem = 'busy' | 'closed' | 'refused' | 'expired' | 'network' | 'invalid'

export interface ApplyFormProps {
  locale: string
  token: string
  roles: { id: string; title: string }[]
  timezones: readonly string[]
  limits: { name: number; email: number; discord: number; experience: number; why: number }
  words: ApplyWords
  /** From the address after a post without script: sent, or what went wrong. */
  initial: 'sent' | Problem | null
}

const textareaClass =
  'block min-h-32 w-full rounded-md border border-input bg-background px-3 py-2 text-base text-foreground transition-colors placeholder:text-muted-foreground hover:border-muted-foreground focus-visible:border-ring aria-invalid:border-danger'
const selectClass =
  'block h-11 w-full rounded-md border border-input bg-background px-3 text-base text-foreground transition-colors hover:border-muted-foreground focus-visible:border-ring aria-invalid:border-danger'

/**
 * The apply form. The script works out the browser check (lib/careers/proof)
 * from the first field filled in, so it is ready long before the form is
 * sent, stays on the page, and marks each field the server refused. Without
 * script the form says it needs it, and the server refuses what it posts.
 */
export function ApplyForm({ locale, token: drawn, roles, timezones, limits, words, initial }: ApplyFormProps) {
  const [state, setState] = useState<'idle' | 'sending' | 'sent'>(initial === 'sent' ? 'sent' : 'idle')
  const [problem, setProblem] = useState<Problem | null>(initial === 'sent' ? null : initial)
  const [errors, setErrors] = useState<Partial<Record<FieldName, FieldError>>>({})
  // Marked fields come only from a post sent by script; after one without, none can be.
  const [marked, setMarked] = useState(false)
  const summary = useRef<HTMLDivElement>(null)
  const done = useRef<HTMLOutputElement>(null)
  const zone = useRef<HTMLSelectElement>(null)
  const router = useRouter()
  // The form's first token: a link to this same page draws it again with a new
  // one and keeps what was typed, and the check goes with the token it was for.
  const [token] = useState(drawn)
  const proof = useRef<Promise<string>>(null)
  // Empty when the browser cannot, and then the server refuses the form.
  const check = () => (proof.current ??= solve(token).catch(() => ''))

  // Start on the visitor's own zone when the list has it.
  useEffect(() => {
    const own = Intl.DateTimeFormat().resolvedOptions().timeZone
    if (zone.current && !zone.current.value && timezones.includes(own)) zone.current.value = own
  }, [timezones])

  useEffect(() => {
    if (state === 'sent') done.current?.focus()
  }, [state])

  const message = (name: FieldName): string | undefined => {
    const error = errors[name]
    if (!error) return undefined
    if (error === 'tooLong') return words.errors.tooLong.replace('{max}', String(limits[name as keyof typeof limits] ?? ''))
    return words.errors[error]
  }

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault()
    const form = event.currentTarget
    setState('sending')
    setProblem(null)
    setErrors({})
    try {
      const body = new URLSearchParams(new FormData(form) as unknown as Record<string, string>)
      body.set('proof', await check())
      const response = await fetch(form.action, {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/x-www-form-urlencoded' },
        body,
        credentials: 'same-origin',
      })
      const result = (await response.json().catch(() => null)) as { outcome?: string; errors?: Partial<Record<FieldName, FieldError>> } | null
      if (result?.outcome === 'sent') {
        setState('sent')
        // Back from another page would show this one as it was, its token used.
        router.refresh()
        return
      }
      setState('idle')
      if (result?.outcome === 'invalid' && result.errors) {
        setErrors(result.errors)
        setMarked(true)
        setProblem('invalid')
      } else {
        const known = ['busy', 'closed', 'refused', 'expired'] as const
        setProblem(known.find((outcome) => outcome === result?.outcome) ?? 'network')
      }
    } catch {
      setState('idle')
      setProblem('network')
    }
    requestAnimationFrame(() => summary.current?.focus())
  }

  if (state === 'sent') {
    return (
      <output ref={done} tabIndex={-1} className="block rounded-lg border border-success/40 bg-success/8 p-6 outline-none">
        <span className="block text-lg font-semibold text-foreground">{words.sentTitle}</span>
        <span className="mt-2 block text-muted-foreground">{words.sentBody}</span>
      </output>
    )
  }

  const problemText = problem === 'invalid' ? (marked ? words.errors.summary : words.errors.checkAgain) : problem ? words.errors[problem] : null

  return (
    <form action="/api/careers/apply" method="post" onSubmit={submit} onChange={check} noValidate={false} className="grid gap-5">
      <div ref={summary} tabIndex={-1} className="outline-none" aria-live="polite">
        {problemText && (
          <p role="alert" className="rounded-md border border-danger/40 bg-danger/8 p-3 text-sm font-medium text-danger">
            {problemText}
          </p>
        )}
      </div>
      <noscript>
        <p className="rounded-md border border-danger/40 bg-danger/8 p-3 text-sm font-medium text-danger">{words.needsScript}</p>
      </noscript>
      <input type="hidden" name="locale" value={locale} />
      <input type="hidden" name="token" value={token} />
      {/* A trap for scripts: people never see or reach this field, and its name is none a browser fills in. */}
      <div aria-hidden="true" className="absolute -left-[9999px] h-px w-px overflow-hidden">
        <label htmlFor="apply-leave-blank">Leave this empty</label>
        <input id="apply-leave-blank" name="leave_blank" type="text" tabIndex={-1} autoComplete="off" defaultValue="" />
      </div>

      <Field id="apply-role" label={words.role} error={message('roleId')}>
        {(control) => (
          <select {...control} name="roleId" required defaultValue={roles.length === 1 ? roles[0].id : ''} className={selectClass}>
            <option value="" disabled>
              {words.rolePlaceholder}
            </option>
            {roles.map((role) => (
              <option key={role.id} value={role.id}>
                {role.title}
              </option>
            ))}
          </select>
        )}
      </Field>
      <div className="grid gap-5 sm:grid-cols-2">
        <Field id="apply-name" label={words.name} error={message('name')}>
          {(control) => <Input {...control} name="name" required maxLength={limits.name} autoComplete="name" />}
        </Field>
        <Field id="apply-email" label={words.email} error={message('email')}>
          {(control) => <Input
              {...control}
              name="email"
              type="email"
              required
              maxLength={limits.email}
              // The server's own rule, so the browser asks before sending: a dot after the @.
              pattern="[^\s@]+@[^\s@.]+(\.[^\s@.]+)+"
              autoComplete="email"
              spellCheck={false}
            />}
        </Field>
        <Field id="apply-timezone" label={words.timezone} hint={words.timezoneHint} error={message('timezone')}>
          {(control) => (
            <select {...control} ref={zone} name="timezone" required defaultValue="" className={selectClass}>
              <option value="" disabled>
                {words.timezonePlaceholder}
              </option>
              {timezones.map((name) => (
                <option key={name} value={name}>
                  {name.replaceAll('_', ' ')}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field id="apply-discord" label={words.discord} hint={words.discordHint} error={message('discord')}>
          {(control) => <Input {...control} name="discord" maxLength={limits.discord} autoComplete="off" spellCheck={false} />}
        </Field>
      </div>
      <Field id="apply-experience" label={words.experience} hint={words.experienceHint} error={message('experience')}>
        {(control) => <textarea {...control} name="experience" required maxLength={limits.experience} rows={5} className={textareaClass} />}
      </Field>
      <Field id="apply-why" label={words.why} hint={words.whyHint} error={message('why')}>
        {(control) => <textarea {...control} name="why" required maxLength={limits.why} rows={5} className={textareaClass} />}
      </Field>
      <div>
        <button type="submit" disabled={state === 'sending'} className={buttonClass('default', 'lg')}>
          {state === 'sending' ? words.sending : words.submit}
        </button>
      </div>
    </form>
  )
}
