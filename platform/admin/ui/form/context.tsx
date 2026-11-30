'use client'

import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import type { Json, RestartHow } from './types'

/**
 * What a Form shares with the fields and islands inside it. Values are
 * never registered: the form reads them from its own elements (values.ts)
 * and tells whoever listens when they change. Controls that keep state of
 * their own (a Combobox, a list editor, a secret) listen for the form
 * putting values back (Discard, a save that answered with the server's
 * values) and for a save that went through.
 */
export type FormApi = {
  /** Each field's verdict by name: a message, null once checked and right, or undefined while the form has not looked at it yet. */
  errors: Readonly<Record<string, string | null>>
  /** Saving now. */
  pending: boolean
  /** How many changes are not saved yet. */
  changed: number
  /** Where the last save stands: saving now, just saved, failed, or nothing to say. */
  phase: 'idle' | 'saving' | 'saved' | 'failed'
  /** Why the last save failed, in words, when the server or the connection said why; the fields' own problems are in errors. */
  failure: string | null
  /** How the app restarts, for the restart sentence. */
  restartHow: RestartHow
  /** A control changed its value without an input or change event of its own. */
  notify: () => void
  /** The values as the form would send them now. */
  values: () => Readonly<Record<string, Json>>
  /** A name's value where it started: what the server rendered, or what the last save kept. */
  initial: (name: string) => Json | undefined
  /** Called with each change of the values. */
  subscribe: (listener: () => void) => () => void
  /** Called with the values the form puts back (Discard, or the server's own after a save). */
  onReset: (listener: (values: Readonly<Record<string, Json>>) => void) => () => void
  /** Called with what a save sent, once it went through. */
  onSaved: (listener: (sent: Readonly<Record<string, Json>>) => void) => () => void
}

export const FormContext = createContext<FormApi | null>(null)

/** The Form around this island, or null outside one. */
export function useFormApi(): FormApi | null {
  return useContext(FormContext)
}

const noop = () => () => {}

/**
 * Tells the Form around a control that its value changed, once the change
 * is in the page: for a control that keeps its value in state and writes
 * it to a hidden input, which fires no input event of its own. The first
 * value is where it starts, and says nothing.
 */
export function useNotifyForm(value: unknown): void {
  const form = useFormApi()
  const last = useRef<string | null>(null)
  const key = JSON.stringify(value) ?? ''
  useEffect(() => {
    if (last.current === null) {
      last.current = key
      return
    }
    if (last.current === key) return
    last.current = key
    form?.notify()
  }, [key, form])
}

/** The moment the island first drew, for times shown as "3 days ago": the same on every render, so a line never jumps. */
export function useNow(): number {
  const [now] = useState(() => Date.now())
  return now
}

/**
 * One value of the Form around this island, kept up to date as the owner
 * types: what ShowWhen and a test's result watch. Outside a form, undefined.
 * The first render, on the server and in the browser alike, has the value
 * the server rendered, so the page never jumps as it starts.
 */
export function useFormValue(name: string): Json | undefined {
  const form = useFormApi()
  const read = (from: () => Readonly<Record<string, Json>>) => {
    const values = from()
    return JSON.stringify(Object.hasOwn(values, name) ? values[name] : (form?.initial(name) ?? null))
  }
  const snapshot = useSyncExternalStore(
    form ? form.subscribe : noop,
    () => (form ? read(form.values) : 'null'),
    () => JSON.stringify(form?.initial(name) ?? null),
  )
  return form ? (JSON.parse(snapshot) as Json) : undefined
}

/**
 * What a Field hands the control inside it (the admin UI spec, 4.12): the
 * control puts each on the element a screen reader reads, the input,
 * select or textarea itself, never a wrapper.
 */
export type FieldControl = {
  id: string
  name: string
  /** The help, error and unit ids, in that order, then the lines under the control. */
  describedBy: string | undefined
  invalid: boolean
  required: boolean
  /** Locked: read-only, never disabled, so it can still be focused, read and copied. */
  readOnly: boolean
  /** A change asks for the password again before it is saved: the control puts data-step-up on the element that carries its name. */
  stepUp: boolean
  /** The unit, read out with the control: "seconds". A TextInput shows it as its suffix. */
  unit?: string
  /** The id of the Field's label, for a control that names a part of itself after it. */
  labelId: string
  /** The Field's label, as plain text. */
  label: string
}

export const FieldContext = createContext<FieldControl | null>(null)

/**
 * The Field this control sits in, or null outside one. An app's own
 * control joins a Field by calling it and putting id, name, describedBy,
 * invalid and required on its own element, and data-step-up when stepUp is
 * true on the element that carries the name.
 */
export function useFieldControl(): FieldControl | null {
  return useContext(FieldContext)
}
