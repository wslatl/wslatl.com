'use client'

import { createContext, useCallback, useContext, useEffect, useId, useMemo, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { cn } from '../../../lib/cn'
import { useAdminText } from '../../components/admin-text'
import { CountBadge } from '../badge'
import { Button } from '../button'
import { clockTime, shortTime, zoneLabel } from '../format'
import { useFormApi } from '../form/context'
import { postJson } from '../form/post'
import type { AdminRoute, Json } from '../form/types'
import { Icon } from '../icon'
import { IconButton } from '../icon-button'
import { Kbd } from '../kbd'
import { openDialogCount } from '../modal'
import { revealEvent } from '../reveal-target'
import { tones } from '../tone'
import { writeView, type ViewPref } from './view'

export type SaveState = 'saved' | 'unsaved' | 'saving' | 'blocked' | 'failed'

export type SaveStateProps = {
  /** As the server knows it. Inside a Form, the Form's own state comes first: unsaved, saving, not saved. */
  state: SaveState
  /** When it was last saved, from the server, so it is still true after a reload. */
  savedAt?: string
  /** "Commit 1a2b3c4" with its link. */
  savedNote?: React.ReactNode
  /** Problems that stop a save. */
  blockedCount?: number
  /** Why the last save failed. */
  failedReason?: string
  /** "Save to GitHub": the Form's SubmitButton, or a button of the app's. */
  primary: React.ReactNode
  /** "Discard changes", "View on the site". */
  secondary?: React.ReactNode[]
}

type EditorValue = {
  state: SaveState
  problems: number
  previewBusy: boolean
  setPreviewBusy: (busy: boolean) => void
}

const EditorContext = createContext<EditorValue | null>(null)

/** The editor around a part: its save state, for a header's badge, and the preview's busy state. */
export function useEditor(): EditorValue | null {
  return useContext(EditorContext)
}

const steps = [30, 35, 40, 45, 50, 55, 60, 65, 70] as const
const nearest = (value: number) => steps.reduce((best, step) => (Math.abs(step - value) < Math.abs(best - value) ? step : best), 50)

/** "Saved 4:02 PM CT" today, "Saved Nov 18, 4:02 PM CT" before. */
function savedWhen(iso: string | undefined, locale: Parameters<typeof clockTime>[1]): string | null {
  if (!iso) return null
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return null
  const now = Date.now()
  return dayIn(date.getTime()) === dayIn(now) ? clockTime(date, locale) : `${shortTime(date, now, locale)} ${zoneLabel}`
}

/** A moment's day in CT, to tell today from the rest. */
function dayIn(value: number): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Chicago' }).format(value)
}

/** The save state as it is now: a Form around the editor says what the server cannot know yet. */
function useSaveState(save: SaveStateProps, issuesProblems: () => number) {
  const form = useFormApi()
  if (!form) return { state: save.state, problems: save.blockedCount ?? 0, reason: save.failedReason }
  const marked = Object.values(form.errors).filter(Boolean).length
  if (form.pending) return { state: 'saving' as const, problems: 0, reason: undefined }
  if (form.phase === 'failed') {
    const problems = marked + issuesProblems()
    return problems > 0 ? { state: 'blocked' as const, problems, reason: undefined } : { state: 'failed' as const, problems: 0, reason: form.failure ?? save.failedReason }
  }
  if (form.changed > 0) return { state: 'unsaved' as const, problems: 0, reason: undefined }
  return { state: form.phase === 'saved' ? ('saved' as const) : save.state, problems: save.blockedCount ?? 0, reason: save.failedReason }
}

export type EditorFrameProps = {
  id: string
  header: React.ReactNode
  source: { label: string; node: React.ReactNode }
  preview: { label: string; node: React.ReactNode; busy?: boolean; title?: string; description?: string }
  details: { label: string; node: React.ReactNode }
  save: SaveStateProps
  issues?: React.ReactNode
  extras?: React.ReactNode
  view: ViewPref
}

/**
 * The long-form editor's moving parts (the admin UI spec, 4.55), over one
 * DOM that CSS lays out by the page's width:
 *
 * - From an 880px page the text and its preview sit side by side, with a
 *   separator the owner drags or moves with Left and Right (5% a step, from
 *   30:70 to 70:30), Home and End, and Enter for 50:50. It is remembered in
 *   this browser, so the server draws it at once with one of nine classes.
 * - From 880px to 1279px the details column is folded to a 48px strip: the
 *   save state, Save, the problem count and Show details, which opens the
 *   column over the right of the preview. It is not modal: typing goes on,
 *   and Escape, Hide details or a click in the text closes it.
 * - From 1280px the column is open, sticky and scrolling on its own, so Save
 *   never scrolls away; Hide details folds it, and that is remembered.
 * - Under 880px: one column, the details folded ("Details", open while a
 *   field there has a problem), Write and Preview as tabs that both stay
 *   mounted, the checks, and a sticky bar with the save state and Save.
 *
 * The save state is said once and in words, here and in EditorSaveBadge in
 * the header: from a Form around it when there is one, else from the
 * page. Ctrl or Cmd + S saves, wherever on the page the focus is.
 */
export function EditorFrame({ id, header, source, preview, details, save, issues, extras, view }: EditorFrameProps) {
  const { t, locale } = useAdminText()
  const made = useId().replace(/[^\w-]/g, '')
  const form = useFormApi()
  const root = useRef<HTMLDivElement>(null)
  const row = useRef<HTMLDivElement>(null)
  const separator = useRef<HTMLDivElement>(null)
  const primaryBox = useRef<HTMLDivElement>(null)
  const [split, setSplit] = useState(view.split ?? 50)
  const [tabs, setTabs] = useState(view.tabs ?? false)
  const [folded, setFolded] = useState(view.folded ?? false)
  const [overlay, setOverlay] = useState(false)
  const [pane, setPane] = useState<'write' | 'preview'>('write')
  const [detailsOpen, setDetailsOpen] = useState(false)
  const [width, setWidth] = useState<'narrow' | 'mid' | 'wide'>(view.folded ? 'mid' : 'wide')
  const [previewBusy, setPreviewBusy] = useState(false)

  const ids = { source: `${made}-source`, preview: `${made}-preview`, details: `${made}-details`, fields: `${made}-fields`, issues: `${id}-issues`, write: `${made}-tab-write`, read: `${made}-tab-preview` }

  const issuesProblems = useCallback(() => {
    const list = root.current?.querySelector(`#${CSS.escape(ids.issues)}`)
    return list ? list.querySelectorAll('[data-severity="error"]').length : 0
  }, [ids.issues])
  const saved = useSaveState(save, issuesProblems)
  const busy = preview.busy || previewBusy

  // How wide the page is, for the parts of the ARIA that differ: tabs or side by side, a column or an overlay.
  useEffect(() => {
    const element = root.current
    if (!element || typeof ResizeObserver === 'undefined') return
    const measure = () => {
      const size = element.getBoundingClientRect().width
      setWidth(size < 880 ? 'narrow' : size < 1280 ? 'mid' : 'wide')
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [])

  const asTabs = width === 'narrow' || tabs
  const overlayMode = width === 'mid' || (width === 'wide' && folded)

  // A field with a problem opens the details on a phone; a link to one in the folded column opens the overlay.
  const errors = form?.errors
  useEffect(() => {
    const fields = root.current?.querySelector(`#${CSS.escape(ids.fields)}`)
    if (!errors || !fields) return
    const wrong = Object.entries(errors).flatMap(([name, said]) => (said ? [name] : []))
    // oxlint-disable-next-line react/set-state-in-effect -- the fields live in the DOM, so which ones are wrong is read once the Form has marked them
    if (wrong.some((name) => fields.querySelector(`[data-field="${CSS.escape(name)}"]`))) setDetailsOpen(true)
  }, [errors, ids.fields])
  useEffect(() => {
    const column = root.current?.querySelector(`#${CSS.escape(ids.details)}`)
    if (!column) return
    const show = () =>
      flushSync(() => {
        setDetailsOpen(true)
        setOverlay(true)
      })
    column.addEventListener(revealEvent, show)
    return () => column.removeEventListener(revealEvent, show)
  }, [ids.details])

  // Escape closes the overlay, and focus returns to the strip's button.
  useEffect(() => {
    if (!overlay) return
    const key = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOverlay(false)
      root.current?.querySelector<HTMLElement>('[data-editor-show-details]')?.focus()
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [overlay])

  /** Save, from the strip or a shortcut: the save card's own primary button, so there is one way to save. */
  const clickSave = useCallback(() => {
    const button = primaryBox.current?.querySelector<HTMLElement>('button[type="submit"], button, a')
    button?.click()
  }, [])

  // Ctrl or Cmd + S anywhere on the page saves, so the browser's "Save page as" never opens over an editor. A Form saves
  // for a key pressed inside it and prevents the default; one pressed outside is handed to it, so it queues the same way.
  const inForm = form !== null
  useEffect(() => {
    const key = (event: KeyboardEvent) => {
      if (event.defaultPrevented || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || event.key.toLowerCase() !== 's') return
      event.preventDefault()
      // Not from behind a dialog, unless it is the one the editor is in.
      if (openDialogCount() > (root.current?.closest('dialog') ? 1 : 0)) return
      if (inForm) root.current?.closest('form')?.requestSubmit()
      else clickSave()
    }
    document.addEventListener('keydown', key)
    return () => document.removeEventListener('keydown', key)
  }, [inForm, clickSave])

  const remember = (next: ViewPref) => writeView(id, { split, tabs, folded, ...next })

  // The separator: the live width through the CSSOM while it moves, then one of the nine steps.
  const dragging = useRef(false)
  const moveTo = (value: number) => {
    const next = Math.min(70, Math.max(30, value))
    // Settled on a step: the class says it again, and the live width goes.
    root.current?.style.removeProperty('--admin-split')
    setSplit(next)
    remember({ split: next })
  }
  const onKey = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const by = { ArrowLeft: -5, ArrowRight: 5 } as const
    if (event.key in by) {
      event.preventDefault()
      moveTo(nearest(split + by[event.key as keyof typeof by]))
    } else if (event.key === 'Home') {
      event.preventDefault()
      moveTo(30)
    } else if (event.key === 'End') {
      event.preventDefault()
      moveTo(70)
    } else if (event.key === 'Enter') {
      event.preventDefault()
      moveTo(50)
    }
  }
  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0) return
    dragging.current = true
    event.currentTarget.setPointerCapture(event.pointerId)
  }
  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current || !row.current) return
    const box = row.current.getBoundingClientRect()
    const share = Math.min(70, Math.max(30, ((event.clientX - box.left) / box.width) * 100))
    root.current?.style.setProperty('--admin-split', String(Math.round(share)))
  }
  const onPointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging.current || !row.current) return
    dragging.current = false
    event.currentTarget.releasePointerCapture(event.pointerId)
    const box = row.current.getBoundingClientRect()
    moveTo(nearest(((event.clientX - box.left) / box.width) * 100))
  }

  const value = useMemo<EditorValue>(() => ({ state: saved.state, problems: saved.problems, previewBusy: busy, setPreviewBusy }), [saved.state, saved.problems, busy])

  const when = savedWhen(save.savedAt, locale)
  const spoken =
    saved.state === 'saved'
      ? when
        ? t('ui.editor.savedAt', { when })
        : t('ui.form.saved')
      : saved.state === 'unsaved'
        ? t('ui.editor.unsaved')
        : saved.state === 'saving'
          ? t('ui.form.saving')
          : saved.state === 'blocked'
            ? t('ui.form.notSavedFix', { count: Math.max(1, saved.problems) })
            : [t('ui.form.notSaved'), saved.reason].filter(Boolean).join(' ')
  const stateLine = (where: 'card' | 'bar') => {
    const look =
      saved.state === 'saved'
        ? { icon: 'circle-check' as const, text: tones.success.text }
        : saved.state === 'unsaved'
          ? { icon: 'triangle-alert' as const, text: tones.warning.text }
          : saved.state === 'saving'
            ? { icon: 'loader-circle' as const, text: 'text-muted-foreground' }
            : { icon: 'circle-alert' as const, text: tones.danger.text }
    const words =
      saved.state === 'saved'
        ? when
          ? t('ui.editor.savedAt', { when })
          : t('ui.form.saved')
        : saved.state === 'unsaved'
          ? t('ui.editor.notYet')
          : saved.state === 'saving'
            ? t('ui.form.saving')
            : saved.state === 'blocked'
              ? null
              : t('ui.form.notSaved')
    return (
      <p className={cn('flex min-w-0 items-start gap-2 text-sm font-medium', where === 'bar' && 'flex-1')}>
        <Icon name={look.icon} className={cn('mt-0.5', look.text, saved.state === 'saving' && 'animate-spin motion-reduce:animate-none')} />
        <span className="min-w-0 text-pretty">
          {words}
          {saved.state === 'blocked' && (
            <a href={`#${ids.issues}`} className="text-danger underline underline-offset-2">
              {t('ui.form.notSavedFix', { count: Math.max(1, saved.problems) })}
            </a>
          )}
          {saved.state === 'failed' && saved.reason && <span className="block font-normal text-muted-foreground">{saved.reason}</span>}
        </span>
      </p>
    )
  }

  return (
    <EditorContext value={value}>
      <div
        ref={root}
        id={id}
        data-editor=""
        data-split={split}
        data-mode={tabs ? 'tabs' : 'split'}
        data-folded={folded ? '' : undefined}
        data-overlay={overlay && overlayMode ? '' : undefined}
        data-pane={pane}
        data-details-open={detailsOpen ? '' : undefined}
        className="admin-editor flex min-w-0 flex-col gap-6"
      >
        <div className="min-w-0">{header}</div>
        {/* The save state, said as it changes, from a place no width hides. */}
        {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an explicit status role is announced more reliably across screen readers than <output>'s implicit one */}
        <p role="status" className="sr-only">
          {spoken}
        </p>
        <div className="admin-editor-main">
          <div className="admin-editor-panes">
            <div className="admin-editor-tabs flex items-end justify-between gap-2 border-b">
              <div role={asTabs ? 'tablist' : undefined} aria-label={asTabs ? t('ui.editor.panes') : undefined} className="flex gap-1">
                {(['write', 'preview'] as const).map((which) => (
                  <button
                    key={which}
                    type="button"
                    id={which === 'write' ? ids.write : ids.read}
                    role={asTabs ? 'tab' : undefined}
                    aria-selected={asTabs ? pane === which : undefined}
                    aria-controls={which === 'write' ? ids.source : ids.preview}
                    tabIndex={asTabs && pane !== which ? -1 : 0}
                    onClick={() => setPane(which)}
                    onKeyDown={(event) => {
                      if (!asTabs) return
                      if (event.key === 'ArrowRight' || event.key === 'ArrowLeft' || event.key === 'Home' || event.key === 'End') {
                        event.preventDefault()
                        const next = event.key === 'Home' ? 'write' : event.key === 'End' ? 'preview' : pane === 'write' ? 'preview' : 'write'
                        setPane(next)
                        root.current?.querySelector<HTMLElement>(`#${CSS.escape(next === 'write' ? ids.write : ids.read)}`)?.focus()
                      }
                    }}
                    className="admin-editor-tab -mb-px inline-flex min-h-11 items-center rounded-t-md border-b-2 border-transparent px-3 text-sm font-medium text-muted-foreground transition-control hover:text-foreground focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring aria-selected:border-link aria-selected:text-foreground"
                  >
                    {which === 'write' ? source.label : preview.label}
                  </button>
                ))}
              </div>
              <Button
                variant="ghost"
                size="sm"
                icon={tabs ? 'columns-3' : 'list'}
                aria-pressed={tabs}
                onClick={() => {
                  setTabs(!tabs)
                  remember({ tabs: !tabs })
                }}
                className="admin-editor-mode mb-1"
              >
                {tabs ? t('ui.editor.sideBySide') : t('ui.editor.tabs')}
              </Button>
            </div>
            <div ref={row} className="admin-editor-row">
              <section
                id={ids.source}
                role={asTabs ? 'tabpanel' : 'region'}
                aria-labelledby={asTabs ? ids.write : `${ids.source}-label`}
                className="admin-editor-source min-w-0"
                onPointerDown={() => {
                  if (overlay) setOverlay(false)
                }}
              >
                <h2 id={`${ids.source}-label`} className="admin-editor-pane-label mb-2 text-sm font-semibold">
                  {source.label}
                </h2>
                {source.node}
              </section>
              {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex, jsx-a11y/no-noninteractive-element-interactions -- a window splitter is a focusable separator that the arrow keys move (WAI-ARIA) */}
              <div
                ref={separator}
                // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an hr can hold neither focus nor the grip; a window splitter is a focusable element with the separator role
                role="separator"
                aria-orientation="vertical"
                aria-label={t('ui.editor.split')}
                aria-valuenow={split}
                aria-valuemin={30}
                aria-valuemax={70}
                aria-controls={`${ids.source} ${ids.preview}`}
                // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- the same splitter; from oxlint 1.98 the rule reports here
                tabIndex={0}
                onKeyDown={onKey}
                onPointerDown={onPointerDown}
                onPointerMove={onPointerMove}
                onPointerUp={onPointerUp}
                className="admin-editor-separator"
              >
                <span aria-hidden="true" className="admin-editor-grip" />
              </div>
              <section
                id={ids.preview}
                role={asTabs ? 'tabpanel' : 'region'}
                aria-labelledby={asTabs ? ids.read : `${ids.preview}-label`}
                aria-busy={busy || undefined}
                className="admin-editor-preview min-w-0"
              >
                <h2 id={`${ids.preview}-label`} className="admin-editor-pane-label mb-2 text-sm font-semibold">
                  {preview.label}
                </h2>
                <div className={cn('card p-4 transition-control @min-[35rem]/page:p-6', busy && 'opacity-60')}>
                  {(preview.title || preview.description) && (
                    <div className="mb-4 border-b pb-4">
                      {preview.title && <p className="text-2xl font-semibold text-balance">{preview.title}</p>}
                      {preview.description && <p className="mt-1 text-sm text-pretty text-muted-foreground">{preview.description}</p>}
                    </div>
                  )}
                  {preview.node}
                </div>
              </section>
            </div>
          </div>

          <div className="admin-editor-strip">
            <div className="sr-only">{stateLine('card')}</div>
            <IconButton icon="check" label={t('ui.editor.save')} variant="secondary" size="sm" onClick={clickSave} />
            {saved.problems > 0 && <CountBadge count={saved.problems} tone="attention" label={t('ui.editor.problems', { count: saved.problems })} />}
            <IconButton
              icon={overlay ? 'panel-right-close' : 'panel-right-open'}
              label={overlay ? t('ui.editor.hideDetails') : t('ui.editor.showDetails')}
              size="sm"
              data-editor-show-details=""
              aria-expanded={overlay}
              aria-controls={ids.details}
              onClick={() => {
                if (width === 'wide' && folded) {
                  setFolded(false)
                  remember({ folded: false })
                } else setOverlay((was) => !was)
              }}
            />
          </div>

          <aside id={ids.details} aria-label={details.label} className="admin-editor-details">
            <div className="admin-editor-head flex items-center justify-between gap-2">
              <button
                type="button"
                aria-expanded={detailsOpen}
                aria-controls={ids.fields}
                onClick={() => setDetailsOpen((was) => !was)}
                className="admin-editor-details-toggle inline-flex min-h-11 items-center gap-2 rounded-md text-sm font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
              >
                <Icon name="chevron-right" className={cn('text-muted-foreground transition-transform motion-reduce:transition-none', detailsOpen && 'rotate-90')} />
                {details.label}
              </button>
              <p className="admin-editor-details-title text-sm font-semibold">{details.label}</p>
              <IconButton
                icon="panel-right-close"
                label={t('ui.editor.hideDetails')}
                size="sm"
                className="admin-editor-hide"
                onClick={() => {
                  if (overlay) {
                    setOverlay(false)
                    root.current?.querySelector<HTMLElement>('[data-editor-show-details]')?.focus()
                    return
                  }
                  setFolded(true)
                  remember({ folded: true })
                }}
              />
            </div>
            <div className="admin-editor-save flex flex-col gap-3 card p-4">
              {stateLine('card')}
              <div ref={primaryBox} data-editor-primary="" className="flex flex-wrap items-center gap-3">
                {save.primary}
                <Kbd keys={['mod', 's']} />
              </div>
              {saved.state === 'unsaved' && when && <p className="text-xs text-muted-foreground">{t('ui.editor.lastSaved', { when })}</p>}
              {save.savedNote && <div className="text-xs text-muted-foreground">{save.savedNote}</div>}
              {save.secondary && save.secondary.length > 0 && <div className="flex flex-wrap gap-2">{save.secondary}</div>}
            </div>
            <div id={ids.fields} className="admin-editor-fields flex flex-col gap-4 card p-4">
              {details.node}
            </div>
            {issues && (
              <div id={ids.issues} tabIndex={-1} className="admin-editor-issues outline-none">
                {issues}
              </div>
            )}
            {extras && <div className="admin-editor-extras flex flex-col gap-4">{extras}</div>}
          </aside>

          <div className="admin-editor-bar admin-bottom-bar sticky z-30 flex items-center gap-3 rounded-2xl border bg-popover px-4 py-3 text-popover-foreground shadow-raised">
            {stateLine('bar')}
            <div className="shrink-0">{save.primary}</div>
          </div>
        </div>
      </div>
    </EditorContext>
  )
}

/** The save state as a badge for the editor's PageHeader: said in words, from the same place as the save card. */
export function EditorSaveBadge() {
  const { t } = useAdminText()
  const editor = useEditor()
  if (!editor) return null
  const look = { saved: tones.success, unsaved: tones.warning, saving: tones.neutral, blocked: tones.danger, failed: tones.danger }[editor.state]
  const words = {
    saved: t('ui.form.saved'),
    unsaved: t('ui.editor.unsaved'),
    saving: t('ui.form.saving'),
    blocked: t('ui.form.notSavedFix', { count: Math.max(1, editor.problems) }),
    failed: t('ui.form.notSaved'),
  }[editor.state]
  return (
    <span className={cn('inline-flex max-w-full items-center gap-1.5 rounded-full border border-transparent px-2 py-0.5 text-xs font-medium', look.soft)}>
      <Icon name={editor.state === 'saving' ? 'loader-circle' : look.icon} className={cn('size-3.5', editor.state === 'saving' && 'animate-spin motion-reduce:animate-none')} />
      {words}
    </span>
  )
}

/**
 * A preview drawn by the app's own route after the text has been still for
 * 700ms (4.55): it posts { values } with the named fields of the Form
 * around it and hands back the route's JSON, the latest answer winning.
 * While a new one is drawn the old one stays, dimmed, with aria-busy. The
 * app's own client component draws the answer.
 */
export function useLivePreview<T = Record<string, unknown>>({ route, fields, delay = 700 }: { route: AdminRoute; fields: readonly string[]; delay?: number }) {
  const form = useFormApi()
  const editor = useEditor()
  const [state, setState] = useState<{ data: T | null; busy: boolean; failed: boolean }>({ data: null, busy: false, failed: false })
  const setBusy = editor?.setPreviewBusy
  const names = fields.join('\n')
  useEffect(() => {
    if (!form) return
    const wanted = names.split('\n')
    const read = (): Record<string, Json> => {
      const now = form.values()
      return Object.fromEntries(wanted.map((name) => [name, Object.hasOwn(now, name) ? now[name] : (form.initial(name) ?? null)]))
    }
    let last = JSON.stringify(read())
    let timer: ReturnType<typeof setTimeout> | undefined
    let controller: AbortController | null = null
    const changed = () => {
      const values = read()
      const key = JSON.stringify(values)
      if (key === last) return
      last = key
      clearTimeout(timer)
      timer = setTimeout(async () => {
        controller?.abort()
        const own = new AbortController()
        controller = own
        setBusy?.(true)
        setState((was) => ({ ...was, busy: true }))
        try {
          const { status, data } = await postJson(route, { values }, { signal: own.signal })
          if (own.signal.aborted) return
          setState(status >= 200 && status < 300 ? { data: data as T, busy: false, failed: false } : (was) => ({ ...was, busy: false, failed: true }))
        } catch {
          if (own.signal.aborted) return
          setState((was) => ({ ...was, busy: false, failed: true }))
        } finally {
          if (controller === own) setBusy?.(false)
        }
      }, delay)
    }
    const stop = form.subscribe(changed)
    return () => {
      stop()
      clearTimeout(timer)
      controller?.abort()
      setBusy?.(false)
    }
  }, [form, route, names, delay, setBusy])
  return state
}
