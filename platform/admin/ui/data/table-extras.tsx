'use client'

import { useRouter } from 'next/navigation'
import { startTransition, useContext, useEffect, useId, useRef, useState } from 'react'
import { cn } from '../../../lib/cn'
import { useAdminText } from '../../components/admin-text'
import { ActionScopeContext } from '../action/runner'
import { Button } from '../button'
import { menuItem } from '../control'
import { Box, boxInput } from '../form/checkbox'
import { IconButton } from '../icon-button'
import { place, unplace } from '../menu-island'
import { writeView } from './view'

/**
 * The chevron at a row's start that shows the full-width row under it
 * (4.31): the audit log's details, drawn on the server, hidden until asked
 * for. It names its row and says whether it is open.
 */
export function RowExpander({ controls, label, id }: { controls: string; label: string; id?: string }) {
  const [open, setOpen] = useState(false)
  useEffect(() => {
    const row = document.getElementById(controls)
    if (row) row.hidden = !open
  }, [open, controls])
  return (
    <IconButton
      id={id}
      icon="chevron-right"
      label={label}
      size="sm"
      tooltip={false}
      aria-expanded={open}
      aria-controls={controls}
      onClick={() => setOpen((was) => !was)}
      className={cn('relative z-10 [&_svg]:transition-transform', open && '[&_svg]:rotate-90')}
    />
  )
}

export type ColumnChoice = { key: string; label: string; shown: boolean }

const shownOf = (columns: readonly ColumnChoice[]) => new Set(columns.filter((column) => column.shown).map((column) => column.key))

/**
 * The table's Columns button (4.31): a menu of the columns that may be
 * hidden, each a checkbox, and Reset columns. The choice is kept in this
 * browser's view preferences, which the server reads, so the table is
 * drawn without them from the first paint. The key column is never listed.
 */
export function ColumnsMenu({ tableId, columns }: { tableId: string; columns: readonly ColumnChoice[] }) {
  const { t } = useAdminText()
  const router = useRouter()
  const scope = useContext(ActionScopeContext)
  const made = useId()
  const menuId = `${tableId}-columns`
  const [shown, setShown] = useState(() => shownOf(columns))
  // The server drew the table again with the columns as they are now: the boxes follow it.
  const [given, setGiven] = useState(columns)
  if (given !== columns) {
    setGiven(columns)
    setShown(shownOf(columns))
  }
  const [open, setOpen] = useState(false)
  const wrapper = useRef<HTMLDivElement>(null)
  const popover = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const menu = popover.current
    const button = wrapper.current?.querySelector<HTMLElement>('[popovertarget]')
    if (!menu || !button) return
    const toggle = (event: Event) => {
      const isOpen = (event as ToggleEvent).newState === 'open'
      setOpen(isOpen)
      if (isOpen) {
        place(menu, button, 'bottom-end', `--admin-${menuId.replace(/[^\w-]/g, '')}`)
        menu.querySelector<HTMLElement>('input')?.focus()
      } else unplace(menu, button)
    }
    menu.addEventListener('toggle', toggle)
    return () => menu.removeEventListener('toggle', toggle)
  }, [menuId])

  const redraw = () => (scope ? scope.refresh() : startTransition(() => router.refresh()))

  const choose = (key: string, on: boolean) => {
    const next = new Set(shown)
    if (on) next.add(key)
    else next.delete(key)
    setShown(next)
    writeView(tableId, { hidden: columns.filter((column) => !next.has(column.key)).map((column) => column.key) })
    redraw()
  }

  return (
    <div ref={wrapper} className="relative inline-flex">
      <Button variant="ghost" size="sm" icon="columns-3" popoverTarget={menuId} aria-controls={menuId} aria-expanded={open}>
        {t('ui.table.columns')}
      </Button>
      <div ref={popover} id={menuId} popover="auto" data-admin-menu="" data-placement="bottom-end" className="m-0 w-max min-w-[200px] max-w-[min(320px,calc(100vw-2rem))] rounded-2xl border bg-popover p-2 text-popover-foreground shadow-raised">
        <fieldset>
          <legend className="sr-only">{t('ui.table.columns')}</legend>
          <ul className="flex flex-col gap-0.5">
            {columns.map((column) => (
              <li key={column.key}>
                <label htmlFor={`${made}-${column.key}`} className={cn(menuItem, 'cursor-pointer items-center')}>
                  <Box
                    input={
                      <input
                        id={`${made}-${column.key}`}
                        type="checkbox"
                        data-menu-item=""
                        checked={shown.has(column.key)}
                        onChange={(event) => choose(column.key, event.currentTarget.checked)}
                        className={boxInput(false)}
                      />
                    }
                  />
                  <span className="min-w-0 flex-1 text-pretty">{column.label}</span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>
        <div className="mt-1 border-t pt-1">
          <button
            type="button"
            data-menu-item=""
            onClick={() => {
              writeView(tableId, null)
              popover.current?.hidePopover()
              redraw()
            }}
            className={menuItem}
          >
            {t('ui.table.resetColumns')}
          </button>
        </div>
      </div>
    </div>
  )
}
