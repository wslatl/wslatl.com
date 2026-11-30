'use client'

import { useEffect, useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { cn } from '../../../lib/cn'
import { useAdminText } from '../../components/admin-text'
import { CountBadge } from '../badge'
import { useFormApi } from '../form/context'
import { revealEvent } from '../reveal-target'

export type TabItem = {
  value: string
  label: string
  panel: React.ReactNode
  /** Problems the server already knows of in this panel, on top of any field the Form around it marks. */
  problems?: number
}

export type TabsProps = {
  /** The tab list's name: "Guide". */
  label: string
  items: TabItem[]
  defaultValue?: string
  /** Chosen from outside: the editor's Write and Preview. */
  value?: string
  onValueChange?: (value: string) => void
  className?: string
  /** Classes for each panel, such as a height. */
  panelClassName?: string
}

/**
 * Tabs inside one page (the admin UI spec, 4.37): Write and Preview, Draft
 * and Translate. Every panel renders on the server and stays mounted:
 * switching only moves `hidden`, so what was typed, a running job and a
 * scroll position survive a switch. A tab whose panel holds a field the
 * Form marks wrong shows the count in the attention tone, "Draft, 2
 * problems", and a link to such a field (an ErrorSummary's) chooses its
 * tab first. Left and Right move and choose, Home and End go to the ends,
 * Tab goes into the panel. A row that does not fit scrolls sideways inside
 * itself.
 */
export function Tabs({ label, items, defaultValue, value, onValueChange, className, panelClassName }: TabsProps) {
  const { t } = useAdminText()
  const made = useId()
  const form = useFormApi()
  const [own, setOwn] = useState(defaultValue ?? items[0]?.value)
  const current = value ?? own
  const tabs = useRef(new Map<string, HTMLButtonElement>())
  const panels = useRef(new Map<string, HTMLDivElement>())
  const [marked, setMarked] = useState<Record<string, number>>({})

  const choose = (next: string, focus = false) => {
    if (value === undefined) setOwn(next)
    onValueChange?.(next)
    if (focus) tabs.current.get(next)?.focus()
  }
  const chooseNow = useRef(choose)
  useEffect(() => {
    chooseNow.current = choose
  })

  // A link to a field in a hidden panel shows that panel first, at once, so the focus that follows lands.
  const itemKeys = items.map((item) => item.value).join('\n')
  useEffect(() => {
    const listeners: [HTMLDivElement, () => void][] = []
    for (const key of itemKeys.split('\n')) {
      const panel = panels.current.get(key)
      if (!panel) continue
      const show = () => flushSync(() => chooseNow.current(key))
      panel.addEventListener(revealEvent, show)
      listeners.push([panel, show])
    }
    return () => {
      for (const [panel, show] of listeners) panel.removeEventListener(revealEvent, show)
    }
  }, [itemKeys])

  // The fields the Form marks wrong, counted in each panel.
  const errors = form?.errors
  useEffect(() => {
    if (!errors) return
    const wrong = Object.entries(errors).flatMap(([name, said]) => (said ? [name] : []))
    const next: Record<string, number> = {}
    for (const key of itemKeys.split('\n')) {
      const panel = panels.current.get(key)
      next[key] = panel ? wrong.filter((name) => panel.querySelector(`[data-field="${CSS.escape(name)}"]`)).length : 0
    }
    // oxlint-disable-next-line react/set-state-in-effect -- the fields live in the panels' DOM, so which panel holds a wrong one is read once the Form has marked it
    setMarked((was) => (Object.keys(next).every((key) => was[key] === next[key]) && Object.keys(was).length === Object.keys(next).length ? was : next))
  }, [errors, itemKeys])

  const keys = (event: React.KeyboardEvent<HTMLButtonElement>, at: number) => {
    let next: number | null = null
    if (event.key === 'ArrowRight') next = (at + 1) % items.length
    else if (event.key === 'ArrowLeft') next = (at - 1 + items.length) % items.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = items.length - 1
    if (next === null) return
    event.preventDefault()
    choose(items[next].value, true)
  }

  const id = (part: 'tab' | 'panel', key: string) => `${made}-${part}-${key.replace(/[^\w-]/g, '_')}`
  return (
    <div className={cn('flex min-w-0 flex-col', className)}>
      <div role="tablist" aria-label={label} className="admin-fade-x flex w-full gap-1 overflow-x-auto border-b">
        {items.map((item, at) => {
          const selected = item.value === current
          const problems = (item.problems ?? 0) + (marked[item.value] ?? 0)
          return (
            <button
              key={item.value}
              ref={(node) => {
                if (node) tabs.current.set(item.value, node)
                else tabs.current.delete(item.value)
              }}
              type="button"
              role="tab"
              id={id('tab', item.value)}
              aria-selected={selected}
              aria-controls={id('panel', item.value)}
              tabIndex={selected ? 0 : -1}
              onClick={() => choose(item.value)}
              onKeyDown={(event) => keys(event, at)}
              className={cn(
                '-mb-px inline-flex min-h-11 shrink-0 items-center gap-2 rounded-t-md border-b-2 px-3 text-sm font-medium whitespace-nowrap transition-control focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring',
                selected ? 'border-link text-foreground' : 'border-transparent text-muted-foreground hover:text-foreground',
              )}
            >
              {problems > 0 ? (
                <>
                  <span aria-hidden="true">{item.label}</span>
                  <CountBadge count={problems} tone="attention" label={t('ui.tabs.problems', { label: item.label, count: problems })} />
                </>
              ) : (
                item.label
              )}
            </button>
          )
        })}
      </div>
      {items.map((item) => (
        <div
          key={item.value}
          ref={(node) => {
            if (node) panels.current.set(item.value, node)
            else panels.current.delete(item.value)
          }}
          role="tabpanel"
          id={id('panel', item.value)}
          aria-labelledby={id('tab', item.value)}
          tabIndex={0}
          hidden={item.value !== current}
          className={cn('min-w-0 pt-4 outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring', panelClassName)}
        >
          {item.panel}
        </div>
      ))}
    </div>
  )
}
