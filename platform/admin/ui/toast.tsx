'use client'

import { useEffect, useRef, useSyncExternalStore } from 'react'
import { cn } from '../../lib/cn'
import { useAdminText } from '../components/admin-text'
import { Icon } from './icon'
import { IconButton } from './icon-button'
import { openDialogCount, subscribeOpenDialogs } from './modal'
import { tones } from './tone'

export type ToastInput = {
  /** success for something that finished; info and neutral for the rest. Never an error, which goes inline where the work was. */
  tone?: 'success' | 'info' | 'neutral'
  /** One short sentence: "Monitor deleted". */
  title: string
  body?: string
  /** Undo, say. The page itself must offer the same, so a missed toast loses nothing. */
  action?: { label: string; run: () => void }
  /** The language its words are in, when it is not the admin's: the page's. */
  lang?: string
}

type Toast = ToastInput & { id: number }

/** Three at most; a fourth puts the oldest away. */
const most = 3

const store: { toasts: readonly Toast[]; listeners: Set<() => void>; next: number } = { toasts: [], listeners: new Set(), next: 1 }
const none: readonly Toast[] = []

function emit() {
  for (const listener of store.listeners) listener()
}

function subscribe(listener: () => void) {
  store.listeners.add(listener)
  return () => store.listeners.delete(listener)
}

/**
 * A short confirmation of something that finished out of view or just
 * before the page changed (the admin UI spec, 4.28): "Monitor deleted",
 * "Invite sent". The Toaster lives in the shell, so a toast raised before a
 * move to another admin page shows on the next one. Never for an error or a
 * warning: those go inline, where the work was.
 */
export function toast(input: ToastInput): void {
  if (typeof window === 'undefined') return
  const title = typeof input.title === 'string' ? input.title.trim() : ''
  if (title === '') return
  const tone: Toast['tone'] = input.tone === 'info' || input.tone === 'neutral' ? input.tone : 'success'
  const next: Toast = { ...input, tone, title, id: store.next++ }
  store.toasts = [...store.toasts, next].slice(-most)
  emit()
}

function dismiss(id: number) {
  store.toasts = store.toasts.filter((item) => item.id !== id)
  emit()
}

/** For tests: puts every toast away. */
export function clearToasts(): void {
  store.toasts = none
  emit()
}

/**
 * Where the toasts show (4.28): bottom right, 24px in, above the save bar;
 * on a phone the whole width but 16px each side. A section named
 * "Messages", each toast spoken politely. While a dialog is open none
 * shows: the dialog says its own result, and the toast follows once it
 * closes.
 */
export function Toaster() {
  const { t } = useAdminText()
  const toasts = useSyncExternalStore(subscribe, () => store.toasts, () => none)
  const dialogs = useSyncExternalStore(subscribeOpenDialogs, openDialogCount, () => 0)
  const shown = dialogs > 0 ? none : toasts
  return (
    <section aria-label={t('ui.toast.region')} className="admin-toaster pointer-events-none fixed right-6 bottom-6 z-50 w-[min(24rem,calc(100%-2rem))] max-sm:right-4 max-sm:left-4 max-sm:w-auto print:hidden">
      <ol aria-live="polite" aria-relevant="additions text" className="flex flex-col gap-2">
        {shown.map((item) => (
          <ToastItem key={item.id} toast={item} dismissLabel={t('ui.toast.dismiss')} />
        ))}
      </ol>
    </section>
  )
}

/**
 * One toast: 6 seconds, or 10 with an action, counted only while it shows,
 * never while the pointer or focus is on it and never while the tab is
 * hidden. It never takes focus; its buttons come at the end of the page.
 */
function ToastItem({ toast: item, dismissLabel }: { toast: Toast; dismissLabel: string }) {
  const element = useRef<HTMLLIElement>(null)
  useEffect(() => {
    const node = element.current
    if (!node) return
    let left = item.action ? 10_000 : 6000
    let started = 0
    let timer: ReturnType<typeof setTimeout> | undefined
    let held = false
    const run = () => {
      if (timer !== undefined || held || document.visibilityState === 'hidden') return
      started = Date.now()
      timer = setTimeout(() => dismiss(item.id), left)
    }
    const pause = () => {
      if (timer === undefined) return
      clearTimeout(timer)
      timer = undefined
      left = Math.max(1000, left - (Date.now() - started))
    }
    const hold = () => {
      held = true
      pause()
    }
    const release = () => {
      // Focus may still be inside, or the pointer over it.
      if (node.matches(':hover') || node.contains(document.activeElement)) return
      held = false
      run()
    }
    const visibility = () => (document.visibilityState === 'hidden' ? pause() : run())
    // After focus has landed, so a move between the toast's own buttons keeps it held.
    let later: ReturnType<typeof setTimeout> | undefined
    const onFocusOut = () => {
      clearTimeout(later)
      later = setTimeout(release, 0)
    }
    node.addEventListener('pointerenter', hold)
    node.addEventListener('pointerleave', release)
    node.addEventListener('focusin', hold)
    node.addEventListener('focusout', onFocusOut)
    document.addEventListener('visibilitychange', visibility)
    run()
    return () => {
      clearTimeout(timer)
      clearTimeout(later)
      node.removeEventListener('pointerenter', hold)
      node.removeEventListener('pointerleave', release)
      node.removeEventListener('focusin', hold)
      node.removeEventListener('focusout', onFocusOut)
      document.removeEventListener('visibilitychange', visibility)
    }
  }, [item.id, item.action])
  const tone = item.tone ?? 'success'
  return (
    <li
      ref={element}
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an item of the Toaster's list, each said politely as it arrives
      role="status"
      aria-atomic="true"
      lang={item.lang}
      className="admin-toast pointer-events-auto flex items-start gap-3 rounded-2xl border bg-popover px-4 py-3 text-sm text-popover-foreground shadow-raised"
    >
      {tone !== 'neutral' && <Icon name={tones[tone].icon} className={cn('mt-0.5', tones[tone].text)} />}
      <div className="min-w-0 flex-1">
        <p className="font-semibold text-pretty break-words">{item.title}</p>
        {item.body && <p className="mt-0.5 text-pretty break-words text-muted-foreground">{item.body}</p>}
        {item.action && (
          <button
            type="button"
            onClick={() => {
              item.action?.run()
              dismiss(item.id)
            }}
            className="mt-2 inline-flex min-h-6 items-center rounded-md text-sm font-semibold text-link underline decoration-link/50 underline-offset-2 hover:decoration-current pointer-coarse:min-h-11"
          >
            {item.action.label}
          </button>
        )}
      </div>
      <IconButton icon="x" label={dismissLabel} size="sm" tooltip={false} onClick={() => dismiss(item.id)} className="-mt-1 -mr-2" />
    </li>
  )
}
