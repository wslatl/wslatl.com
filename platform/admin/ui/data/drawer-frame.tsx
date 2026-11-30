'use client'

import { useRouter } from 'next/navigation'
import { useEffect, useId, useLayoutEffect, useRef } from 'react'
import { cn } from '../../../lib/cn'
import { useAdminText } from '../../components/admin-text'
import { Icon } from '../icon'
import { IconButton } from '../icon-button'
import { checkLayer, countOpenDialog } from '../modal'
import { Skeleton } from '../skeleton'
import { type } from '../type'

/**
 * The list a row was opened from in this tab, so closing its drawer goes
 * Back to it rather than adding the list again on top of the history: one
 * entry for opening, and Back closes it (the admin UI spec, 4.38).
 */
let openedFrom: string | null = null

/** A table's frame says which list it opened a row from, as it opens it. */
export function markOpenedFrom(listAddress: string): void {
  openedFrom = listAddress
}

export type DrawerFrameProps = {
  title: string
  titleLang?: string
  status?: React.ReactNode
  /** "Open full page", when the row has a page of its own. */
  fullPageHref?: string
  fullPageLabel?: string
  /** The list without the row open: where closing goes. */
  closeHref: string
  /** The neighbouring rows' addresses in the list's own order, null at either end, with the app's whole words for each. */
  previous?: { href: string | null; label: string }
  next?: { href: string | null; label: string }
  size?: 'md' | 'lg'
  /** The row's own actions. On a phone they sit in a sticky footer. */
  actions?: React.ReactNode
  /** The phone's back arrow, in the app's words: "Back to the delivery log". */
  backLabel?: string
  /** While the server's part of it is on its way: its title at once, stand-ins for the rest. */
  loading?: boolean
  children?: React.ReactNode
}

const sizes = { md: 'sm:max-w-[30rem]', lg: 'sm:max-w-[40rem]' } as const

/**
 * A table row's details beside the list (the admin UI spec, 4.38). The
 * server draws it as an open dialog in the page, so without script it is a
 * plain section with a link back to the list; as it starts it becomes
 * modal, the list behind it inert and focus inside, starting on its title,
 * which is a place to read before it is a place to act. Close, Escape and
 * a click on the backdrop close it, by going Back when the row was opened
 * from the list in this tab; Previous and Next replace the row in the
 * address. A confirm or the password opens over it as the one stacked
 * layer.
 */
export function DrawerFrame({
  title,
  titleLang,
  status,
  fullPageHref,
  fullPageLabel,
  closeHref,
  previous,
  next,
  size = 'md',
  actions,
  backLabel,
  loading = false,
  children,
}: DrawerFrameProps) {
  const { t } = useAdminText()
  const router = useRouter()
  const made = useId()
  const ref = useRef<HTMLDialogElement>(null)
  const heading = useRef<HTMLHeadingElement>(null)
  const closingItself = useRef(false)
  const closeTo = useRef(closeHref)
  useLayoutEffect(() => {
    closeTo.current = closeHref
  }, [closeHref])

  const close = () => {
    const to = closeTo.current
    if (openedFrom === to) {
      openedFrom = null
      router.back()
    } else router.replace(to, { scroll: false })
  }
  const closeNow = useRef(close)
  useLayoutEffect(() => {
    closeNow.current = close
  })

  useLayoutEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    checkLayer(dialog, 'first')
    const uncount = countOpenDialog()
    try {
      // Open in the page as the server drew it: shut that, then open it as modal.
      if (dialog.open && !dialog.matches(':modal')) {
        closingItself.current = true
        dialog.close()
      }
      if (!dialog.open) dialog.showModal()
    } catch {
      dialog.setAttribute('open', '')
    }
    heading.current?.focus({ preventScroll: true })
    return () => {
      uncount()
      if (dialog.open) {
        closingItself.current = true
        try {
          dialog.close()
        } catch {
          dialog.removeAttribute('open')
        }
      }
    }
  }, [])

  useEffect(() => {
    const dialog = ref.current
    if (!dialog) return
    const cancel = (event: Event) => {
      event.preventDefault()
      closeNow.current()
    }
    const closed = () => {
      if (closingItself.current) {
        closingItself.current = false
        return
      }
      // The browser closed it without asking (a second Escape): it is the list's to close.
      if (dialog.isConnected) closeNow.current()
    }
    dialog.addEventListener('cancel', cancel)
    dialog.addEventListener('close', closed)
    return () => {
      dialog.removeEventListener('cancel', cancel)
      dialog.removeEventListener('close', closed)
    }
  }, [])

  const pressedOnBackdrop = useRef(false)
  const titleId = `${made}-title`
  const endsId = `${made}-ends`
  const atEnd = previous && next ? (previous.href === null ? t('ui.drawer.first') : next.href === null ? t('ui.drawer.last') : null) : null

  /** A neighbour: a link that replaces the row in the address, or, at an end, a button that stays focusable and says why it does nothing. */
  const neighbour = (to: { href: string | null; label: string } | undefined, icon: 'chevron-up' | 'chevron-down') => {
    if (!to) return null
    if (to.href === null) return <IconButton icon={icon} label={to.label} size="sm" variant="secondary" tooltip={false} aria-disabled aria-describedby={endsId} className="cursor-not-allowed opacity-60" />
    const href = to.href
    return (
      <a
        href={href}
        aria-label={to.label}
        onClick={(event) => {
          if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
          event.preventDefault()
          router.replace(href, { scroll: false })
        }}
        className="relative inline-flex size-8 shrink-0 items-center justify-center rounded-md border border-input bg-field text-foreground transition-control hover:border-muted-foreground hover:bg-accent focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring pointer-coarse:after:absolute pointer-coarse:after:top-1/2 pointer-coarse:after:left-1/2 pointer-coarse:after:size-11 pointer-coarse:after:-translate-1/2"
      >
        <Icon name={icon} />
      </a>
    )
  }

  return (
    // oxlint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- Escape is the keyboard's way out, through the dialog's own cancel event
    <dialog
      ref={ref}
      open
      aria-labelledby={titleId}
      data-admin-modal=""
      data-row-drawer=""
      data-layer="first"
      data-side="end"
      onPointerDown={(event) => {
        pressedOnBackdrop.current = event.target === event.currentTarget
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget && pressedOnBackdrop.current) close()
        pressedOnBackdrop.current = false
      }}
      className={cn('overflow-hidden border bg-popover p-0 text-popover-foreground shadow-overlay', 'm-0 ml-auto h-dvh max-h-none w-full max-w-none rounded-none border-y-0 border-r-0 sm:rounded-l-2xl', sizes[size])}
    >
      <div className="flex h-full flex-col">
        <div className="flex flex-col gap-3 border-b px-4 pt-4 pb-4 sm:px-6 sm:pt-5">
          <div className="flex items-start gap-3">
            {/* A phone's way back sits at the start, where a page's back link would be. */}
            <a
              href={closeHref}
              onClick={(event) => {
                if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
                event.preventDefault()
                close()
              }}
              className="-ml-1 inline-flex min-h-11 items-center gap-1.5 rounded-md px-1 text-sm font-medium text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:hidden"
            >
              <Icon name="arrow-left" />
              {backLabel ?? t('ui.drawer.backToList')}
            </a>
            {(previous || next) && (
              <div className="hidden shrink-0 items-center gap-1.5 sm:flex">
                {neighbour(previous, 'chevron-up')}
                {neighbour(next, 'chevron-down')}
              </div>
            )}
            <div className="hidden min-w-0 flex-1 sm:block" />
            <a
              href={closeHref}
              aria-label={t('ui.dialog.close')}
              onClick={(event) => {
                if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return
                event.preventDefault()
                close()
              }}
              className="relative ml-auto hidden size-8 shrink-0 items-center justify-center rounded-md text-muted-foreground transition-control hover:bg-accent hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring sm:inline-flex"
            >
              <Icon name="x" />
            </a>
          </div>
          {atEnd && (
            <p id={endsId} className="hidden text-[13px]/[18px] text-muted-foreground sm:block">
              {atEnd}
            </p>
          )}
          <h2 ref={heading} id={titleId} tabIndex={-1} lang={titleLang} className={cn(type.dialogTitle, 'line-clamp-3 text-balance wrap-anywhere outline-none')}>
            {title}
          </h2>
          {(status || fullPageHref) && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
              {status}
              {fullPageHref && (
                <a href={fullPageHref} className="inline-flex min-h-6 items-center gap-1 rounded-md text-sm font-medium text-link underline decoration-link/50 underline-offset-2 hover:decoration-current focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring">
                  {fullPageLabel ?? t('ui.drawer.fullPage')}
                  <Icon name="arrow-up-right" className="size-3.5" />
                </a>
              )}
            </div>
          )}
        </div>
        {/* One set of the row's actions: under the header from 640px, a sticky footer above the safe area on a phone. */}
        {actions && (
          <div className="order-1 flex flex-wrap items-start gap-2 border-b px-4 py-3 sm:px-6 max-sm:order-3 max-sm:flex-col max-sm:border-t max-sm:border-b-0 max-sm:pb-[calc(0.75rem+env(safe-area-inset-bottom))] max-sm:*:w-full">
            {actions}
          </div>
        )}
        <div data-modal-body="" aria-busy={loading || undefined} className="order-2 min-h-0 flex-1 overflow-y-auto px-4 py-4 sm:px-6 sm:py-5">
          {loading ? (
            <div aria-hidden="true" className="flex flex-col gap-4">
              <Skeleton shape="text" lines={3} />
              <Skeleton shape="block" height="md" />
              <Skeleton shape="text" lines={2} />
            </div>
          ) : (
            children
          )}
        </div>
      </div>
    </dialog>
  )
}
