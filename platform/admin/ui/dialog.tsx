'use client'

import { cloneElement, isValidElement, useId, useRef, useState } from 'react'
import { useAdminText } from '../components/admin-text'
import { Button } from './button'
import { Modal } from './modal'

export type DialogProps = {
  title: string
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
 * A dialog (the admin UI spec, 4.38): a native <dialog> opened with
 * showModal, so the page behind is inert, focus stays inside, Escape asks
 * to close it, and focus goes back to what opened it. A click on the
 * backdrop closes it too, except while a Form inside it has unsaved
 * changes: then the backdrop does nothing, and Escape or Close ask
 * "Discard your changes?" first, as the one stacked layer, so a stray click
 * never loses typing. It is the first layer: a confirm, the password, a
 * secret shown once or a reason may open over it, and nothing else.
 */
export function Dialog({ title, description, trigger, open, onOpenChange, size = 'md', side = 'center', footer, dismissible = true, initialFocus, headerActions, children }: DialogProps) {
  const { t } = useAdminText()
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
          title={t('ui.dialog.discardTitle')}
          role="alertdialog"
          size="sm"
          layer="second"
          initialFocus={`${made}-keep`}
          onClose={() => setAsking(null)}
          footer={
            // The safe choice first and focused, as Cancel is in every confirm.
            <>
              <Button id={`${made}-keep`} onClick={() => setAsking(null)}>
                {t('ui.dialog.keepEditing')}
              </Button>
              <Button
                variant="danger-secondary"
                onClick={() => {
                  setAsking(null)
                  change(false)
                }}
              >
                {t('ui.dialog.discard')}
              </Button>
            </>
          }
        >
          <p className="text-sm text-pretty text-foreground">{t('ui.dialog.discardBody', { count: asking })}</p>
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
