'use client'

import { useEffect, useId, useLayoutEffect, useRef } from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '../lib/cn'

export type ModalProps = {
  /** Its name, the h2 at its top. */
  title: string
  /** The Close button's accessible name, in the page's language (`platform.dialog.close`). Not needed while it is not dismissible. */
  closeLabel: string
  description?: React.ReactNode
  /** sm 400px, md 560px, lg 720px; a sheet along the bottom on a phone. */
  size?: 'sm' | 'md' | 'lg'
  /** The actions, secondary first and the primary last, so it is rightmost and last to Tab to. */
  footer?: React.ReactNode
  /** false: Escape and the backdrop do nothing, and onHeld says why (SecretReveal). */
  dismissible?: boolean
  /** Escape, the backdrop or Close, when it may close, and which of them asked. */
  onClose: (how: 'escape' | 'backdrop' | 'button') => void
  /** Escape or the backdrop while it may not close. */
  onHeld?: () => void
  /** The id of what takes focus first. Left out, the first field, else the first button. */
  initialFocus?: string
  /** alertdialog for a question that interrupts, such as "Leave without saving?". */
  role?: 'dialog' | 'alertdialog'
  /** The id of a part of the body that describes the dialog, when it is not the description: the reasons the password is asked for. */
  describedBy?: string
  /** center (the default): a dialog. end: a Drawer from the right, full height, 480px (md) or 640px (lg), the whole width on a phone. */
  side?: 'center' | 'end'
  /**
   * Which of the two layers it is (4.38). first: a page's Dialog or Drawer,
   * which never opens over another dialog. second (the default): one of
   * the five that may open over a first one (a confirm, the password, a
   * secret shown once, a reason, the leave confirm), never over another
   * second one. Breaking the rule is a mistake in the page, said in the
   * console.
   */
  layer?: 'first' | 'second'
  /** More data attributes for the dialog element, for a stylesheet or a script of the caller's to find it by. */
  attributes?: Record<`data-${string}`, string>
  /** Words beside the header's Close: a Drawer's "Open full page". */
  headerActions?: React.ReactNode
  className?: string
  children?: React.ReactNode
}

const sizes = { sm: 'sm:max-w-[25rem]', md: 'sm:max-w-[35rem]', lg: 'sm:max-w-[45rem]' } as const
const drawerSizes = { sm: 'sm:max-w-[30rem]', md: 'sm:max-w-[30rem]', lg: 'sm:max-w-[40rem]' } as const

/**
 * How many dialogs are open now, for the parts that wait while one
 * is (the Toaster holds its toasts until the last one closes, 4.28).
 */
const openDialogs = { count: 0, listeners: new Set<() => void>() }

/** Counts a dialog in while it is open: call on open, and the returned function on close. */
export function countOpenDialog(): () => void {
  openDialogs.count++
  for (const listener of openDialogs.listeners) listener()
  let counted = true
  return () => {
    if (!counted) return
    counted = false
    openDialogs.count--
    for (const listener of openDialogs.listeners) listener()
  }
}

/** Subscribes to the count of open dialogs, for useSyncExternalStore. */
export function subscribeOpenDialogs(listener: () => void): () => void {
  openDialogs.listeners.add(listener)
  return () => openDialogs.listeners.delete(listener)
}

export const openDialogCount = () => openDialogs.count

/**
 * The two layers' rule, checked as a dialog opens (4.38): a first layer
 * over nothing, a second over at most a first. The other dialogs open now
 * are the ones in the browser's top layer.
 */
export function checkLayer(dialog: HTMLDialogElement, layer: 'first' | 'second', openSelector = 'dialog[data-modal][open]'): void {
  const others = [...document.querySelectorAll<HTMLDialogElement>(openSelector)].filter((other) => other !== dialog)
  if (layer === 'first' && others.length > 0) {
    console.error('A first-layer dialog opened over another dialog. Only a question that interrupts, a second-layer dialog, may open over one.')
  } else if (layer === 'second' && others.some((other) => other.getAttribute('data-layer') === 'second')) {
    console.error('A dialog opened over a second-layer dialog. Nothing opens over the second layer: the next step takes its place in the same dialog.')
  }
}

/** What can take focus inside, fields before buttons. */
const fields = 'input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled])'
const focusable = 'button:not([disabled]), [href], input:not([type="hidden"]):not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * The native dialog every dialog of the kit is drawn in, public pages and
 * the admin alike (the admin UI spec, 4.38): opened with showModal, so the page behind is inert, focus stays
 * inside, and a second one opened over it stacks in the browser's top
 * layer. Escape asks to close it, a click on the backdrop too, and focus
 * goes back to whatever opened it. Raised, 16px corners, the overlay
 * shadow; under 640px a sheet from the bottom with its buttons full width,
 * the primary on top. Mounted while open, gone when closed, and drawn at
 * the end of the page, so a dialog opened from inside a form is never a
 * part of that form.
 */
export function Modal({
  title,
  closeLabel,
  description,
  size = 'sm',
  footer,
  dismissible = true,
  onClose,
  onHeld,
  initialFocus,
  role = 'dialog',
  describedBy,
  side = 'center',
  layer = 'second',
  headerActions,
  attributes,
  className,
  children,
}: ModalProps) {
  const id = useId()
  const ref = useRef<HTMLDialogElement>(null)
  const pressedOnBackdrop = useRef(false)
  const closingItself = useRef(false)
  // The latest handlers, for the listeners added once.
  const handlers = useRef({ dismissible, onClose, onHeld })
  useLayoutEffect(() => {
    handlers.current = { dismissible, onClose, onHeld }
  })
  // What opening reads, as it was when the Modal mounted: it opens once, so a
  // later change to either must not open it again.
  const atOpen = useRef({ layer, initialFocus })

  useLayoutEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const { layer: openedLayer, initialFocus: focusFirst } = atOpen.current
    const opener = document.activeElement instanceof HTMLElement ? document.activeElement : null
    checkLayer(dialog, openedLayer)
    const uncount = countOpenDialog()
    if (!dialog.open) {
      try {
        dialog.showModal()
      } catch {
        dialog.setAttribute('open', '')
      }
    }
    const first = (focusFirst && document.getElementById(focusFirst)) || dialog.querySelector<HTMLElement>(fields) || dialog.querySelector<HTMLElement>(`[data-modal-body] ${focusable}, [data-modal-footer] ${focusable}`)
    first?.focus()
    return () => {
      uncount()
      // Out of the top layer first: while it is modal everything behind it
      // is inert, and an inert element cannot take focus. The close event
      // this fires later is the Modal's own, never the browser's.
      if (dialog.open) {
        closingItself.current = true
        try {
          dialog.close()
        } catch {
          dialog.removeAttribute('open')
        }
      }
      // Back to what opened it, when it is still there to take focus.
      if (opener?.isConnected) opener.focus()
    }
    // Opened once, as it mounts; its focus is the opener's to get back.
  }, [])

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const ask = () => {
      const { dismissible: may, onClose: close, onHeld: held } = handlers.current
      if (may) close('escape')
      else held?.()
    }
    const cancel = (event: Event) => {
      event.preventDefault()
      ask()
    }
    // A browser may close a dialog without asking, at a second Escape in a
    // row. Then it opens again until whoever owns it says it may close.
    const closed = () => {
      if (closingItself.current) {
        closingItself.current = false
        return
      }
      if (!dialog.isConnected) return
      try {
        dialog.showModal()
      } catch {
        dialog.setAttribute('open', '')
      }
      ask()
    }
    dialog.addEventListener('cancel', cancel)
    dialog.addEventListener('close', closed)
    return () => {
      dialog.removeEventListener('cancel', cancel)
      dialog.removeEventListener('close', closed)
    }
  }, [])

  const titleId = `${id}-title`
  const descriptionId = [description ? `${id}-description` : null, describedBy].filter(Boolean).join(' ') || undefined
  const drawer = side === 'end'
  // Drawn at the end of the page, never inside the form that opened it, so
  // its own fields and form are never part of that form.
  if (typeof document === 'undefined') return null
  return createPortal(
    // The backdrop is the dialog itself, around its panel: a press that
    // starts and ends there closes it, so a drag out of a field never does.
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- Escape is the keyboard's way out, through the dialog's own cancel event
    <dialog
      ref={ref}
      role={role === 'alertdialog' ? 'alertdialog' : undefined}
      aria-labelledby={titleId}
      aria-describedby={descriptionId}
      {...attributes}
      data-modal=""
      data-layer={layer}
      data-side={side}
      onPointerDown={(event) => {
        pressedOnBackdrop.current = event.target === event.currentTarget
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && pressedOnBackdrop.current) {
          const { dismissible: may, onClose: close, onHeld: held } = handlers.current
          if (may) close('backdrop')
          else held?.()
        }
        pressedOnBackdrop.current = false
      }}
      className={cn(
        'overflow-hidden border bg-popover p-0 text-popover-foreground shadow-overlay',
        drawer
          ? cn('m-0 ml-auto h-dvh max-h-none w-full max-w-none rounded-none border-y-0 border-r-0 sm:rounded-l-2xl', drawerSizes[size])
          : cn(
              'm-auto w-[calc(100%-2rem)] max-w-none rounded-2xl',
              'max-sm:mb-0 max-sm:w-full max-sm:rounded-b-none max-sm:border-b-0',
              'max-h-[calc(100dvh-1rem)] sm:max-h-[calc(100dvh-4rem)]',
              sizes[size],
            ),
        className,
      )}
    >
      <div className={cn('flex flex-col', drawer ? 'h-full' : 'max-h-[inherit]')}>
        <div className={cn('flex items-start gap-3 px-4 pt-4 sm:px-6 sm:pt-6', drawer && 'border-b pb-4 sm:pb-5')}>
          <div className="min-w-0 flex-1">
            <h2 id={titleId} className="text-lg font-semibold text-balance">
              {title}
            </h2>
            {description && (
              <div id={descriptionId} className="mt-1 max-w-[65ch] text-sm text-pretty text-muted-foreground">
                {description}
              </div>
            )}
          </div>
          {headerActions && <div className="flex shrink-0 flex-wrap items-center gap-2">{headerActions}</div>}
          {dismissible && (
            <button
              type="button"
              aria-label={closeLabel}
              onClick={() => handlers.current.onClose('button')}
              // On a touch screen the pseudo-element makes the hit area 44px, while the icon stays its size.
              className="relative -mt-1 -mr-1.5 inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-transparent text-muted-foreground transition-control hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-coarse:after:absolute pointer-coarse:after:top-1/2 pointer-coarse:after:left-1/2 pointer-coarse:after:size-11 pointer-coarse:after:-translate-1/2"
            >
              <X aria-hidden="true" className="size-4 shrink-0" />
            </button>
          )}
        </div>
        <div data-modal-body="" className="min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6">
          {children}
        </div>
        {footer && (
          <div
            data-modal-footer=""
            className={cn(
              'flex flex-col-reverse gap-2 px-4 pt-1 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:flex-row sm:flex-wrap sm:items-center sm:justify-end sm:px-6 sm:pb-6 max-sm:*:w-full',
              drawer && 'border-t pt-3 sm:pt-4',
            )}
          >
            {footer}
          </div>
        )}
      </div>
    </dialog>,
    document.body,
  )
}
