'use client'

import dynamic from 'next/dynamic'
import { useRouter } from 'next/navigation'
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, useTransition } from 'react'
import { cn } from '../../../lib/cn'
import { useAdminText } from '../../components/admin-text'
import { ActionScopeContext, type ActionScope } from '../action/scope'
import { AlertBox } from '../alert-box'
import { Button } from '../button'
import { IconButton } from '../icon-button'
import { markOpenedFrom } from './drawer-origin'
import { listHref, readListParams, type FilterDef, type ListState } from './list'

// The drawer's frame is loaded when a row is opened, never for a list whose rows have none.
const DrawerFrame = dynamic(() => import('./drawer-frame').then((module) => module.DrawerFrame))

type Failure = { label: string; subject?: string; message: string }

export type TableFrameValue = {
  id: string
  /** The row keys of this page, in order. */
  pageKeys: readonly string[]
  selected: ReadonlySet<string>
  toggle: (key: string, on: boolean) => void
  /** Ticks or unticks every row of this page. */
  setPage: (on: boolean) => void
  clear: () => void
  /** Every row that matches is chosen, not only this page's: the action then sends the filter. */
  allMatching: boolean
  setAllMatching: (on: boolean) => void
  total: number | null
  /** The list as it shows now: the address's, or, filtered in the browser, the one the owner has typed and chosen since. */
  list: ListState
  busy: boolean
  failure: Failure | null
  dismissFailure: () => void
  /** Filtered in the browser: what the rows island found, for the count and the checkboxes. */
  report: (found: { count: string; pageKeys: readonly string[]; total: number }) => void
  countText: string | null
}

const TableFrameContext = createContext<TableFrameValue | null>(null)

/** The table around a part, for its row checkboxes, its bulk bar and its failures. */
export function useTableFrame(): TableFrameValue | null {
  return useContext(TableFrameContext)
}

export type TableFrameProps = {
  id: string
  /** What the table is: the region's name. */
  caption: string
  list: ListState
  pageKeys: readonly string[]
  total: number | null
  /** Filtered in the browser: its filters and sortable columns, so the frame reads the address as the server does. */
  client?: { defs: readonly FilterDef[]; sorts: readonly string[] }
  className?: string
  children: React.ReactNode
}

const plainClick = (event: React.MouseEvent) => event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey

/** The list's GET form an event came from, if any. */
const toolbarOf = (target: EventTarget | null) => (target instanceof Element ? target.closest<HTMLFormElement>('form[data-list-toolbar]') : null)

/** A control whose arrow keys change its value, a select or a date: it goes only on Enter, on leaving it, or on a pointer's choice. */
const isChoice = (target: EventTarget | null): target is HTMLSelectElement | HTMLInputElement =>
  target instanceof HTMLSelectElement || (target instanceof HTMLInputElement && target.type === 'date')

/** The parts of the address that make it another list: moving between them clears what was ticked. */
const shapeOf =(list: ListState) => JSON.stringify([list.q, list.filters, list.sort, list.dir, list.page, list.size, list.cursor])

/**
 * A table's frame (the admin UI spec, 4.31): a region named by its caption
 * that the browser may move focus to. Its links and its toolbar's GET form
 * work with no script; with it, the frame moves between lists in a
 * transition, so the old rows stay at 60% under a progress line until the
 * new ones arrive. Search goes 300ms after typing stops, replacing the
 * address. A filter never goes on every change, since the arrow keys
 * change a closed select on Windows: a choice made with the pointer goes
 * at once, one made with the keyboard on Enter or as focus leaves it.
 * After a change, focus stays on the control that was used, or moves to
 * the frame when that control has gone. Rows ticked here are this page's,
 * and go when the list changes, which is said.
 */
export function TableFrame({ id, caption, list: given, pageKeys: givenKeys, total: givenTotal, client, className, children }: TableFrameProps) {
  const { t } = useAdminText()
  const router = useRouter()
  const frame = useRef<HTMLElement>(null)
  const [busy, startTransition] = useTransition()
  const [selected, setSelected] = useState<ReadonlySet<string>>(() => new Set())
  const [allMatching, setAllMatching] = useState(false)
  const [failure, setFailure] = useState<Failure | null>(null)
  const [said, setSaid] = useState('')
  const [opening, setOpening] = useState<{ key: string; title: string } | null>(null)
  // Filtered in the browser, the frame keeps the list's state itself, in step with the address.
  const [own, setOwn] = useState(given)
  const [found, setFound] = useState<{ count: string; pageKeys: readonly string[]; total: number } | null>(null)
  // The server drew the list again (a refresh, Back): its state is the one shown.
  const [drawn, setDrawn] = useState(given)
  if (drawn !== given) {
    setDrawn(given)
    setOwn(given)
  }
  const list = client ? own : given
  const pageKeys = client && found ? found.pageKeys : givenKeys
  const total = client && found ? found.total : givenTotal
  const focusWasInside = useRef(false)
  const typing = useRef<ReturnType<typeof setTimeout>>(undefined)
  const pointerOn = useRef<Element | null>(null)
  const changed = useRef(new Set<Element>())

  const announce = useCallback((text: string) => {
    // A fresh node each time, so the same words are said again.
    setSaid('')
    setTimeout(() => setSaid(text), 50)
  }, [])

  const serverMove = useCallback(
    (href: string, how: 'push' | 'replace') => {
      focusWasInside.current = Boolean(frame.current?.contains(document.activeElement))
      startTransition(() => (how === 'push' ? router.push(href, { scroll: false }) : router.replace(href, { scroll: false })))
    },
    [router],
  )

  /** Filtered in the browser: the address read as the server reads it, written back with replaceState, and no request. */
  const options = useMemo(
    () =>
      client
        ? {
            path: given.path,
            sorts: client.sorts,
            sort: given.defaults.sort ? { key: given.defaults.sort, dir: given.defaults.dir } : undefined,
            filters: client.defs,
            sizes: given.sizes,
            size: given.defaults.size,
            keep: Object.keys(given.keep),
          }
        : null,
    [client, given],
  )
  const navigate = useCallback(
    (href: string, how: 'push' | 'replace') => {
      if (!options) return serverMove(href, how)
      const url = new URL(href, window.location.origin)
      const next = readListParams(url.searchParams, options)
      setOwn(next)
      try {
        window.history.replaceState(window.history.state, '', listHref(next, { open: next.open, page: next.page }))
      } catch {
        // The address stays as it was; the list still shows what was asked.
      }
    },
    [options, serverMove],
  )

  // Ticked rows belong to one list: a new page, sort or filter clears them, and says so.
  // The state is cleared during render, when the shape differs from the last one seen; the effect only says so aloud.
  const shape = shapeOf(list)
  const [lastShape, setLastShape] = useState(shape)
  const [clearedCount, setClearedCount] = useState(0)
  if (lastShape !== shape) {
    setLastShape(shape)
    if (selected.size > 0 || allMatching) {
      setSelected(new Set())
      setAllMatching(false)
      setClearedCount(clearedCount + 1)
    }
    setFailure(null)
  }
  // The count, not the text, decides: a new translator function alone must not repeat the announcement.
  const announcedCount = useRef(0)
  useEffect(() => {
    if (announcedCount.current === clearedCount) return
    announcedCount.current = clearedCount
    announce(t('ui.selectionCleared'))
  }, [clearedCount, announce, t])

  // After a move: focus stays on the control used, or comes to the frame when that control has gone.
  useEffect(() => {
    if (busy || !focusWasInside.current) return
    focusWasInside.current = false
    const active = document.activeElement
    if (!active || active === document.body || !frame.current?.contains(active)) frame.current?.focus({ preventScroll: true })
  }, [busy])

  // A drawer closed: focus goes back to the row that opened it, or to the frame when that row has left the list.
  const lastOpen = useRef(list.open)
  useEffect(() => {
    const was = lastOpen.current
    lastOpen.current = list.open
    if (!was || list.open) return
    const link = frame.current?.querySelector<HTMLElement>(`[data-row-key="${CSS.escape(was)}"] [data-row-link]`)
    if (link) link.focus({ preventScroll: true })
    else {
      frame.current?.focus({ preventScroll: true })
      announce(t('ui.drawer.gone'))
    }
  }, [list.open, announce, t])

  // Once the move is over, the row's drawer is the server's own.
  if (!busy && opening) setOpening(null)

  // Marks the toolbar as run by script: Apply then shows only while keyboard focus is inside it.
  useEffect(() => {
    frame.current?.querySelectorAll('[data-list-toolbar]').forEach((form) => form.setAttribute('data-scripted', ''))
    return () => clearTimeout(typing.current)
  }, [])

  /** The toolbar's GET form as an address, with empty values left out and the page back to 1. */
  const submit = (form: HTMLFormElement, how: 'push' | 'replace') => {
    clearTimeout(typing.current)
    changed.current.clear()
    const query = new URLSearchParams()
    for (const [name, value] of new FormData(form)) if (typeof value === 'string' && value.trim() !== '') query.append(name, value.trim())
    const text = query.toString()
    navigate(text === '' ? list.path : `${list.path}?${text}`, how)
  }

  const value =useMemo<TableFrameValue>(
    () => ({
      id,
      pageKeys,
      selected,
      toggle: (key, on) => {
        // A row unticked means not every row that matches any more.
        if (!on) setAllMatching(false)
        setSelected((was) => {
          const next = new Set(was)
          if (on) next.add(key)
          else next.delete(key)
          return next
        })
      },
      setPage: (on) => {
        setSelected(on ? new Set(pageKeys) : new Set())
        if (!on) setAllMatching(false)
      },
      clear: () => {
        setSelected(new Set())
        setAllMatching(false)
      },
      allMatching,
      setAllMatching,
      total,
      list,
      busy,
      failure,
      dismissFailure: () => setFailure(null),
      report: (next) =>
        setFound((was) => (was && was.count === next.count && was.total === next.total && was.pageKeys.length === next.pageKeys.length && was.pageKeys.every((key, at) => key === next.pageKeys[at]) ? was : next)),
      countText: client && found ? found.count : null,
    }),
    [id, pageKeys, selected, allMatching, total, list, busy, failure, client, found],
  )

  const scope = useMemo<ActionScope>(
    () => ({
      refresh: () => {
        focusWasInside.current = Boolean(frame.current?.contains(document.activeElement))
        startTransition(() => router.refresh())
      },
      failed: setFailure,
      selecting: selected.size > 0 || allMatching,
    }),
    [router, selected, allMatching],
  )

  return (
    <TableFrameContext value={value}>
      <ActionScopeContext value={scope}>
        {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions, jsx-a11y/no-static-element-interactions -- these listen for the toolbar's controls and the list's links inside, which are the interactive elements */}
        <section
          ref={frame}
          id={`${id}-frame`}
          aria-label={caption}
          tabIndex={-1}
          aria-busy={busy || undefined}
          data-table-frame=""
          data-busy={busy ? '' : undefined}
          data-selecting={selected.size > 0 || allMatching ? '' : undefined}
          className={cn('@container/table relative overflow-clip card outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring', className)}
          onClickCapture={(event) => {
            const link = event.target instanceof Element ? event.target.closest<HTMLAnchorElement>('a[data-list-link]') : null
            if (!link || !plainClick(event) || !frame.current?.contains(link)) return
            event.preventDefault()
            const key = link.getAttribute('data-open-key')
            if (key !== null) {
              // A row's drawer shows at once with its title, the rest following from the server, for the list as it is now.
              setOpening({ key, title: link.textContent?.trim() ?? '' })
              markOpenedFrom(listHref(list, { page: list.page }))
              serverMove(listHref(list, { open: key, page: list.page }), 'push')
              return
            }
            navigate(link.getAttribute('href') ?? list.path, 'push')
          }}
          onSubmitCapture={(event) => {
            const form = event.target instanceof HTMLFormElement && event.target.matches('[data-list-toolbar]') ? event.target : null
            if (!form) return
            event.preventDefault()
            submit(form, 'push')
          }}
          onInputCapture={(event) => {
            const form = toolbarOf(event.target)
            if (!form || !(event.target instanceof HTMLInputElement) || event.target.name !== 'q') return
            clearTimeout(typing.current)
            // In the browser, every key; from the server, once typing stops for 300ms.
            if (client) submit(form, 'replace')
            else typing.current = setTimeout(() => submit(form, 'replace'), 300)
          }}
          onPointerDownCapture={(event) => {
            pointerOn.current = isChoice(event.target) && toolbarOf(event.target) ? event.target : null
          }}
          onChangeCapture={(event) => {
            const form = toolbarOf(event.target)
            if (!form) return
            const target = event.target
            if (target instanceof HTMLInputElement && target.type === 'checkbox') return submit(form, 'push')
            if (!isChoice(target)) return
            // The pointer chose: at once. The keyboard: on Enter, or as focus leaves.
            if (pointerOn.current === target) {
              pointerOn.current = null
              submit(form, 'push')
            } else changed.current.add(target)
          }}
          onKeyDownCapture={(event) => {
            const form = toolbarOf(event.target)
            if (!form || event.key !== 'Enter' || !isChoice(event.target)) return
            event.preventDefault()
            submit(form, 'push')
          }}
          onBlurCapture={(event) => {
            const form = toolbarOf(event.target)
            if (!form || !isChoice(event.target) || !changed.current.has(event.target)) return
            // Leaving for Apply is the same choice; Apply submits it.
            const next = event.relatedTarget
            if (next instanceof HTMLElement && next.matches('[data-apply]')) return
            submit(form, 'push')
          }}
        >
          <progress aria-hidden="true" hidden={!busy} className="admin-table-progress" />
          {children}
          {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an explicit status role is announced more reliably across screen readers than <output>'s implicit one */}
          <p role="status" className="sr-only">
            {said}
          </p>
          {busy && opening && list.open !== opening.key && <DrawerFrame title={opening.title} closeHref={listHref(list, { page: list.page })} loading />}
        </section>
      </ActionScopeContext>
    </TableFrameContext>
  )
}

/**
 * A row action that failed, said above the rows, where the owner is
 * looking even when the row has left the view (4.31): "Pause did not work
 * for API.", then the route's own words. It stays until it is dismissed or
 * the list changes.
 */
export function FrameAlert() {
  const { t } = useAdminText()
  const frame = useTableFrame()
  const failure = frame?.failure ?? null
  return (
    <div className="empty:hidden">
      {failure && (
        <div className="relative px-4 pt-3">
          <AlertBox
            tone="danger"
            live="assertive"
            prefix={t('ui.tone.danger')}
            title={failure.subject ? t('ui.action.failedFor', { action: failure.label, name: failure.subject }) : t('ui.action.failed', { action: failure.label })}
            dismissRoom
          >
            {failure.message}
          </AlertBox>
          <IconButton icon="x" label={t('ui.dismiss')} size="sm" tooltip={false} onClick={frame?.dismissFailure} className="absolute top-5 right-6" />
        </div>
      )}
    </div>
  )
}

/** The toolbar's count, "6 monitors", said after each change. Filtered in the browser, the rows island's. */
export function FrameCount({ text }: { text: string }) {
  const frame = useTableFrame()
  return (
    // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an explicit status role is announced more reliably across screen readers than <output>'s implicit one
    <p role="status" data-list-count="" className="text-sm whitespace-nowrap text-muted-foreground tabular-nums">
      {frame?.countText ?? text}
    </p>
  )
}

/**
 * Under a 640px table the filters fold behind this button, "Filters (2)",
 * and open under the toolbar with Apply at their foot. Without script
 * they are simply shown.
 */
export function FilterToggle({ controls, count }: { controls: string; count: number }) {
  const { t } = useAdminText()
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const filters = document.getElementById(controls)
    if (!filters) return
    if (open) filters.setAttribute('data-open', '')
    else filters.removeAttribute('data-open')
  }, [open, controls])
  return (
    <Button size="sm" icon="filter" aria-expanded={open} aria-controls={controls} onClick={() => setOpen((was) => !was)} className="admin-filter-toggle">
      {t('ui.filters', { count })}
    </Button>
  )
}
