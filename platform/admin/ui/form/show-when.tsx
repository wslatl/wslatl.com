'use client'

import { useFormValue } from './context'
import type { Json } from './types'

export type ShowWhenProps = {
  /** The field it follows, by name: "email.enabled". */
  field: string
  /** Shown while that field holds this value: true for a switch that is on. */
  equals: Json
  children: React.ReactNode
}

/**
 * Fields that matter only when something is on (the admin UI spec, 5.1):
 * the mail server's fields under "Send email". They appear as soon as the
 * field they follow changes, before anything is saved. Hidden, they keep
 * their values and are not checked, so turning a switch off and on again
 * loses nothing. The first render has what the server rendered, so the page
 * never jumps as it starts.
 */
export function ShowWhen({ field, equals, children }: ShowWhenProps) {
  const value = useFormValue(field)
  const shown = JSON.stringify(value ?? null) === JSON.stringify(equals) || (typeof equals === 'boolean' && (value === String(equals) || value === equals))
  return (
    <div hidden={!shown} className="flex flex-col gap-6">
      {children}
    </div>
  )
}
