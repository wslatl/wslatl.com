'use client'

import { cloneElement, isValidElement, useId, useRef, useState } from 'react'
import { buttonBaseClass, buttonClass, buttonSizeClass } from './button-styles'
import { Modal } from './modal'

/** A destructive choice: an outline in the danger colour, so it never reads as the safe one. */
const dangerButton = `${buttonBaseClass} ${buttonSizeClass.default} border border-input bg-transparent text-danger hover:border-danger hover:bg-danger/8`

/** The dialog's own words, in the page's language: `platform.dialog` in the app's messages. */
export type DialogLabels = {
  close: string
  /** Asked when a form inside has unsaved changes and the dialog is closed. */
  discardTitle: string
  keepEditing: string
  discard: string
  discardBody: (count: number) => string
}

export type DialogProps = {
  title: string
  labels: DialogLabels
  description?: React.ReactNode
  /** What opens it. Left out, open and onOpenChange do. */
  trigger?: React.ReactElement
  /** Open now, for a dialog the page opens itself. */
  open?: boolean
  onOpenChange?: (open: boolean) => void
  /** A dialog: sm 400px, md 560px, lg 720px. A Drawer: md 480px, lg 640px. */
  size?: 'sm' | 'md' | 'lg'
  /** end: a Drawer from the right. */
  side?: 'center' | 'end'
  /** The actions, at the foot: secondary, then the primary, rightmost and last in tab order. */
  footer?: React.ReactNode
  /** false: Escape and the backdrop do nothing. */
  dismissible?: boolean
  /** The id of what takes focus first; else the first field; else the first button. */
  initialFocus?: string
  /** In the header, beside Close: a Drawer's "Open full page". */
  headerActions?: React.ReactNode
  children: React.ReactNode
}

type Opener = { onClick?: (event: React.MouseEvent<HTMLElement>) => void; 'aria-haspopup'?: string; 'aria-expanded'?: boolean }

/**
 * A dialog, for public pages and the admin alike (the admin UI spec, 4.38): a native <dialog> opened with
 * showModal, so the page behind is inert, focus stays inside, Escape asks
 * to close it, and focus goes back to what opened it. A click on the
 * backdrop closes it too, except while a Form inside it has unsaved
 * changes: then the backdrop does nothing, and Escape or Close ask
 * "Discard your changes?" first, as the one stacked layer, so a stray click
 * never loses typing. It is the first layer: a confirm, the password, a
 * secret shown once or a reason may open over it, and nothing else.
 */
export function Dialog({ title, labels, description, trigger, open, onOpenChange, size = 'md', side = 'center', footer, dismissible = true, initialFocus, headerActions, children }: DialogProps) {
  const made = useId()
  const [own, setOwn] = useState(false)
  const [asking, setAsking] = useState<number | null>(null)
  const body = useRef<HTMLDivElement>(null)
  const shown = open ?? own

  const change = (next: boolean) => {
    if (open === undefined) setOwn(next)
    onOpenChange?.(next)
  }

  const tryClose = (how: 'escape' | 'backdrop' | 'button') => {
    const unsaved = Number(body.current?.querySelector('form[data-unsaved]')?.getAttribute('data-unsaved') ?? 0)
    if (unsaved > 0) {
      if (how !== 'backdrop') setAsking(unsaved)
      return
    }
    change(false)
  }

  const opener = isValidElement<Opener>(trigger)
    ? cloneElement(trigger, {
        'aria-haspopup': 'dialog',
        'aria-expanded': shown,
        onClick: (event: React.MouseEvent<HTMLElement>) => {
          trigger.props.onClick?.(event)
          if (!event.defaultPrevented) change(true)
        },
      })
    : null

  return (
    <>
      {opener}
      {shown && (
        <Modal
          title={title}
          closeLabel={labels.close}
          description={description}
          size={size}
          side={side}
          layer="first"
          footer={footer}
          dismissible={dismissible}
          initialFocus={initialFocus}
          headerActions={headerActions}
          onClose={tryClose}
        >
          <div ref={body}>{children}</div>
        </Modal>
      )}
      {asking !== null && (
        <Modal
          title={labels.discardTitle}
          closeLabel={labels.close}
          role="alertdialog"
          size="sm"
          layer="second"
          initialFocus={`${made}-keep`}
          onClose={() => setAsking(null)}
          footer={
            // The safe choice first and focused, as Cancel is in every confirm.
            <>
              <button type="button" id={`${made}-keep`} className={buttonClass()} onClick={() => setAsking(null)}>
                {labels.keepEditing}
              </button>
              <button
                type="button"
                className={dangerButton}
                onClick={() => {
                  setAsking(null)
                  change(false)
                }}
              >
                {labels.discard}
              </button>
            </>
          }
        >
          <p className="text-sm text-pretty text-foreground">{labels.discardBody(asking)}</p>
        </Modal>
      )}
    </>
  )
}

/**
 * A Drawer (4.38): a Dialog from the right, full height, 480px (640px for
 * lg), the whole width on a phone, for a quick look and short edits. A
 * long form is a page.
 */
export function Drawer(props: Omit<DialogProps, 'side'>) {
  return <Dialog {...props} side="end" />
}

export type ConfirmDialogProps = {
  title: string
  /** What will happen, in a sentence or two. */
  children: React.ReactNode
  confirmLabel: string
  cancelLabel: string
  /** The Close button's name (`platform.dialog.close`). */
  closeLabel: string
  /** danger: the confirm button is drawn as a destructive one. */
  tone?: 'default' | 'danger'
  open: boolean
  /** Asked with false when the owner cancels, presses Escape or clicks the backdrop, and after a confirm. */
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}

/**
 * A question that interrupts (an alertdialog): Cancel first, and focused, so
 * Enter never confirms by accident, then the confirm button, last in tab
 * order. Escape and the backdrop cancel.
 */
export function ConfirmDialog({ title, children, confirmLabel, cancelLabel, closeLabel, tone = 'default', open, onOpenChange, onConfirm }: ConfirmDialogProps) {
  const made = useId()
  if (!open) return null
  return (
    <Modal
      title={title}
      closeLabel={closeLabel}
      role="alertdialog"
      size="sm"
      layer="first"
      initialFocus={`${made}-cancel`}
      onClose={() => onOpenChange(false)}
      footer={
        <>
          <button type="button" id={`${made}-cancel`} className={buttonClass('outline')} onClick={() => onOpenChange(false)}>
            {cancelLabel}
          </button>
          <button
            type="button"
            className={tone === 'danger' ? dangerButton : buttonClass()}
            onClick={() => {
              onConfirm()
              onOpenChange(false)
            }}
          >
            {confirmLabel}
          </button>
        </>
      }
    >
      <div className="text-sm text-pretty text-foreground">{children}</div>
    </Modal>
  )
}
