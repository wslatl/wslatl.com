'use client'

import { useContext, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { cn } from '../../lib/cn'
import type { IconName } from '../icons'
import { useAdminText } from '../components/admin-text'
import { ActionResultContext, ActionScopeContext } from './action/runner'
import { Button } from './button'
import { menuItem } from './control'
import { IconButton } from './icon-button'
import { InlineResultSlot, useInlineResult } from './inline-result'

export type MenuTrigger = {
  /** The button's name, which names the object: "Actions for API", never "Actions". */
  label: string
  icon?: IconName
  /** Words on the button. Left out, the button is the icon alone, named by label. */
  text?: string
  variant?: 'ghost' | 'secondary'
  size?: 'sm' | 'md'
}

const phone = '(max-width: 639.98px)'

/** Where the menu goes when CSS cannot anchor it: under the button's end, or above its start, kept inside the window. */
export function place(menu: HTMLElement, button: HTMLElement, placement: 'bottom-end' | 'top-start', anchor: string) {
  const style = menu.style
  if (window.matchMedia?.(phone).matches) return
  if (typeof CSS !== 'undefined' && CSS.supports?.('anchor-name: --a')) {
    // Through the CSSOM, which the admin's policy allows; admin.css places it.
    button.style.setProperty('anchor-name', anchor)
    style.setProperty('position-anchor', anchor)
    return
  }
  const box = button.getBoundingClientRect()
  const width = menu.offsetWidth
  const height = menu.offsetHeight
  const gap = 4
  const room = { below: window.innerHeight - box.bottom, above: box.top }
  const up = placement === 'top-start' ? room.above >= height + gap || room.above > room.below : room.below < height + gap && room.above > room.below
  const top = up ? Math.max(8, box.top - height - gap) : Math.min(window.innerHeight - height - 8, box.bottom + gap)
  const left = placement === 'top-start' ? box.left : box.right - width
  style.setProperty('inset', 'auto')
  style.setProperty('top', `${Math.max(8, top)}px`)
  style.setProperty('left', `${Math.min(Math.max(8, left), window.innerWidth - width - 8)}px`)
}

export function unplace(menu: HTMLElement, button: HTMLElement) {
  for (const name of ['position-anchor', 'inset', 'top', 'left']) menu.style.removeProperty(name)
  button.style.removeProperty('anchor-name')
}

/** The rows a keyboard moves between: every item shown, the inactive ones too, which stay focusable. A wide table's rows shown as buttons are left out. */
const rowsOf = (menu: HTMLElement) =>
  [...menu.querySelectorAll<HTMLElement>('[data-menu-item]')].filter((row) => {
    const item = row.closest('li')
    return !item?.hasAttribute('data-wide-hidden') || getComputedStyle(item).display !== 'none'
  })

/**
 * A Menu's moving parts (the admin UI spec, 4.9): its button, which opens
 * the native popover and keeps aria-expanded in step with it; Up, Down,
 * Home and End between its rows, the first of which takes focus as it
 * opens; its place under the button (CSS anchor positioning where the
 * browser has it, else from the button's box through the CSSOM), or a
 * sheet along the bottom on a phone, with a Cancel row; and the line beside
 * the button where the result of an item that acted shows. Escape and a
 * click outside close it with no script at all, and Escape gives focus
 * back to the button.
 */
export function MenuIsland({
  menuId,
  trigger,
  placement,
  className,
  children,
}: {
  menuId: string
  trigger: MenuTrigger
  placement: 'bottom-end' | 'top-start'
  className?: string
  children: React.ReactNode
}) {
  const { t } = useAdminText()
  const scope = useContext(ActionScopeContext)
  const waiting = Boolean(scope?.selecting)
  const [open, setOpen] = useState(false)
  const result = useInlineResult()
  const wrapper = useRef<HTMLDivElement>(null)
  const popover = useRef<HTMLDivElement>(null)
  const waitingNow = useRef(waiting)
  useLayoutEffect(() => {
    waitingNow.current = waiting
  }, [waiting])

  useEffect(() => {
    const menu = popover.current
    const button = wrapper.current?.querySelector<HTMLElement>('[popovertarget]')
    if (!menu || !button) return
    const anchor = `--admin-${menuId.replace(/[^\w-]/g, '')}`
    const before = (event: Event) => {
      // Rows ticked in the table: the row's own actions wait.
      if ((event as ToggleEvent).newState === 'open' && waitingNow.current) event.preventDefault()
    }
    const toggle = (event: Event) => {
      const isOpen = (event as ToggleEvent).newState === 'open'
      setOpen(isOpen)
      if (isOpen) {
        place(menu, button, placement, anchor)
        rowsOf(menu)[0]?.focus()
      } else unplace(menu, button)
    }
    menu.addEventListener('beforetoggle', before)
    menu.addEventListener('toggle', toggle)
    return () => {
      menu.removeEventListener('beforetoggle', before)
      menu.removeEventListener('toggle', toggle)
    }
  }, [menuId, placement])

  const target = useMemo(() => ({ show: result.show, clear: result.clear }), [result.show, result.clear])

  function keys(event: React.KeyboardEvent<HTMLDivElement>) {
    const menu = popover.current
    if (!menu) return
    const rows = rowsOf(menu)
    if (rows.length === 0) return
    const at = rows.indexOf(document.activeElement as HTMLElement)
    let next: number | null = null
    if (event.key === 'ArrowDown') next = at < 0 ? 0 : (at + 1) % rows.length
    else if (event.key === 'ArrowUp') next = at < 0 ? rows.length - 1 : (at - 1 + rows.length) % rows.length
    else if (event.key === 'Home') next = 0
    else if (event.key === 'End') next = rows.length - 1
    if (next === null) return
    event.preventDefault()
    rows[next]?.focus()
  }

  const buttonProps = {
    popoverTarget: menuId,
    'aria-controls': menuId,
    'aria-expanded': open,
    'aria-disabled': waiting || undefined,
  } as const
  return (
    <ActionResultContext value={target}>
      <div ref={wrapper} className={cn('relative inline-flex max-w-full flex-col items-end gap-1', className)}>
        {trigger.text ? (
          <Button variant={trigger.variant ?? 'secondary'} size={trigger.size ?? 'md'} icon={trigger.icon} iconEnd="chevron-down" aria-label={trigger.label === trigger.text ? undefined : trigger.label} {...buttonProps}>
            {trigger.text}
          </Button>
        ) : (
          <IconButton icon={trigger.icon ?? 'more-horizontal'} label={trigger.label} variant={trigger.variant ?? 'ghost'} size={trigger.size ?? 'sm'} {...buttonProps} />
        )}
        {/* oxlint-disable-next-line jsx-a11y/no-static-element-interactions, jsx-a11y/click-events-have-key-events -- the arrow keys and a chosen link close or move within the rows, which are the controls */}
        <div
          ref={popover}
          id={menuId}
          popover="auto"
          data-admin-menu=""
          data-placement={placement}
          onKeyDown={keys}
          onClick={(event) => {
            // A link chosen closes the menu; an action closes it itself before it asks anything.
            const link = event.target instanceof Element ? event.target.closest('a[data-menu-item]') : null
            if (link && link.getAttribute('aria-disabled') !== 'true') popover.current?.hidePopover()
          }}
          className="m-0 w-max min-w-[200px] max-w-[min(320px,calc(100vw-2rem))] rounded-2xl border bg-popover p-2 text-popover-foreground shadow-raised"
        >
          <ul className="flex flex-col gap-0.5">{children}</ul>
          <div className="mt-1 border-t pt-1 sm:hidden">
            <button type="button" popoverTarget={menuId} popoverTargetAction="hide" className={cn(menuItem, 'justify-center')}>
              {t('ui.dialog.cancel')}
            </button>
          </div>
        </div>
        <InlineResultSlot id={`${menuId}-result`} result={result.result} className="max-w-[min(20rem,80vw)] text-left" />
      </div>
    </ActionResultContext>
  )
}
