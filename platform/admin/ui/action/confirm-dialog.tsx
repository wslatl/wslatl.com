'use client'

import { cloneElement, isValidElement, useId } from 'react'
import { InlineResultSlot } from '../inline-result'
import { useActionRunner } from './runner'
import type { PostAction } from './types'

export type ConfirmDialogProps = {
  /** What opens it: a danger-secondary Button, "Delete monitor". */
  trigger: React.ReactElement
  /** A question naming the object: 'Delete monitor "API"?' */
  title: string
  /** The consequence, and whether it can be undone. */
  body: React.ReactNode
  /** Repeats the action: "Delete monitor". */
  confirmLabel: string
  /** "Deleting". */
  pendingLabel?: string
  /** danger: the danger fill on the confirm button, and focus starting on Cancel. The action's own tone unless set. */
  tone?: 'danger' | 'default'
  /** The object's exact name, typed to confirm, for anything that cannot be undone and loses data or affects others. */
  typeToConfirm?: string
  /** Who or what it affects, from the server: "90 days of history and 2 incidents that name it." */
  impact?: string[]
  /** The post it runs once confirmed. Its own confirm, if it has one, is this. */
  action: PostAction
}

type Opener = { onClick?: (event: React.MouseEvent<HTMLElement>) => void; 'aria-haspopup'?: string }

/**
 * A question before something that cannot be undone (the admin UI spec,
 * 4.39), around the control that starts it. It replaces every
 * window.confirm(): the question names the object, the body says what
 * happens and whether it can be undone, and the button repeats the action.
 * From a Dialog or Drawer it opens over it as the one stacked layer; the
 * password, when the action needs it, and a secret, when the answer
 * carries one, take its place in the same layer.
 */
export function ConfirmDialog({ trigger, title, body, confirmLabel, pendingLabel, tone, typeToConfirm, impact, action }: ConfirmDialogProps) {
  const made = useId()
  const runner = useActionRunner(
    { ...action, confirm: undefined },
    { confirm: { title, body, confirmLabel, pendingLabel, typeToConfirm, impact, tone: tone ?? action.tone ?? 'default' } },
  )
  const opener = isValidElement<Opener>(trigger)
    ? cloneElement(trigger, {
        'aria-haspopup': 'dialog',
        onClick: (event: React.MouseEvent<HTMLElement>) => {
          trigger.props.onClick?.(event)
          if (!event.defaultPrevented) runner.start()
        },
      })
    : trigger
  return (
    <>
      {opener}
      {runner.ownsResult && <InlineResultSlot id={`${made}-result`} result={runner.result} />}
      {runner.dialog}
    </>
  )
}
