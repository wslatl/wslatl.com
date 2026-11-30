import Link from 'next/link'
import { useId } from 'react'
import { cn } from '../../lib/cn'
import { ActionButton } from './action/action-button'
import type { ActionDescriptor, LinkAction, MenuItem } from './action/types'
import { Button } from './button'
import { menuItem } from './control'
import { Icon } from './icon'
import { MenuIsland, type MenuTrigger } from './menu-island'
import { NewTabNote } from './new-tab-note'

export type MenuProps = {
  /** The button that opens it. With an icon alone, label is its name, which names the object: "Actions for API". */
  trigger: MenuTrigger
  /** Ordinary items first; destructive ones last, after a separator, each through its confirm. */
  items: readonly MenuItem[]
  /** bottom-end (the default): under the button, its right edges in line. top-start: above it, its left edges in line. */
  placement?: 'bottom-end' | 'top-start'
  /** The popover's id, made once from the table's id, the row's key and the part: "monitors-48213-menu". */
  id?: string
  /** For a row's actions: what they act on, by name, for a failure said above the table. */
  subject?: string
  /** For a table's labelled actions: the items, by place, that a 960px table shows as buttons instead, so its Menu leaves them out there. */
  wideHidden?: readonly number[]
  className?: string
}

/** A link row: inactive but focusable with its reason under it, or a link that closes the menu as it is followed. */
function LinkRow({ item, current }: { item: LinkAction; current?: boolean }) {
  const reasonId = useId()
  const content = (
    <>
      {item.icon ? <Icon name={item.icon} className="mt-0.5" /> : current !== undefined ? <span aria-hidden="true" className="size-4 shrink-0" /> : null}
      <span className="min-w-0 flex-1 text-pretty break-words">
        {item.label}
        {item.disabledReason && (
          <span id={reasonId} className="mt-0.5 block text-[13px]/[18px] font-normal text-muted-foreground">
            {item.disabledReason}
          </span>
        )}
      </span>
      {current && <Icon name="check" className="mt-0.5 text-link" />}
      {item.external && <Icon name="arrow-up-right" className="mt-0.5 text-subtle-foreground" />}
      {item.external && <NewTabNote />}
    </>
  )
  if (item.disabledReason) {
    return (
      // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an <a> without href cannot take focus, and this one must keep it
      <span role="link" tabIndex={0} data-menu-item="" aria-disabled="true" aria-describedby={reasonId} className={menuItem}>
        {content}
      </span>
    )
  }
  if (item.external) {
    return (
      <a href={item.href} target="_blank" rel="noopener noreferrer" data-menu-item="" aria-current={current ? 'true' : undefined} className={menuItem}>
        {content}
      </a>
    )
  }
  return (
    <Link href={item.href} data-menu-item="" aria-current={current ? 'true' : undefined} className={menuItem}>
      {content}
    </Link>
  )
}

function Row({ item, subject, wide }: { item: MenuItem; subject?: string; wide?: boolean }) {
  const hideWide = wide ? '' : undefined
  // A line between groups, for the eye; each row's own words say what it does.
  if (item.kind === 'separator') return <li aria-hidden="true" data-wide-hidden={hideWide} className="-mx-2 my-1 h-px bg-border" />
  const action: ActionDescriptor = item.kind === 'choice' ? item.action : item
  const current = item.kind === 'choice' ? item.current : undefined
  // A choice is named by its own label, whatever its action is called.
  const label = item.label
  const lang = item.kind === 'choice' ? item.lang : undefined
  return (
    <li lang={lang} data-wide-hidden={hideWide}>
      {action.kind === 'link' ? (
        <LinkRow item={{ ...action, label }} current={current} />
      ) : (
        <ActionButton action={{ ...action, label }} appearance="menu-item" subject={subject} current={current} lang={lang} />
      )}
    </li>
  )
}

/**
 * Row actions, "More actions", the language list (the admin UI spec,
 * 4.9): a button that opens a native popover of links and buttons. A
 * disclosure, not role="menu", so screen readers keep their reading keys.
 * Items that cannot be used now keep their place, inactive but focusable,
 * with the reason as their second line. With one item only it is that
 * item, as a ghost Button. Its rows render wherever the Menu is drawn; one
 * small island draws the button and does the keys and the placing, and an
 * item that posts runs through ActionButton.
 */
export function Menu({ trigger, items, placement = 'bottom-end', id, subject, wideHidden = [], className }: MenuProps) {
  const made = useId()
  const menuId = id ?? `menu${made.replace(/[^\w-]/g, '')}`
  const usable = items.flatMap((item, at) => (item.kind === 'separator' ? [] : [{ item, at }]))
  if (usable.length === 0) return null
  const hidden = new Set(wideHidden)
  // Every item shows as a button on a wide table: the Menu is only for narrower ones.
  const allWide = usable.every(({ at }) => hidden.has(at))
  const only = usable.length === 1 && usable[0].item.kind !== 'choice' ? (usable[0].item as ActionDescriptor) : null
  if (only) {
    // One item: it is shown as itself, a ghost button, not behind a menu.
    const place = cn(allWide && 'admin-wide-hidden', className)
    return only.kind === 'post' ? (
      <ActionButton action={only} variant={only.tone === 'danger' ? 'danger-secondary' : 'ghost'} size="sm" subject={subject} className={place} />
    ) : (
      <Button variant="ghost" size="sm" icon={only.icon} href={only.href} external={only.external} disabledReason={only.disabledReason} className={place}>
        {only.label}
      </Button>
    )
  }
  return (
    <MenuIsland menuId={menuId} trigger={trigger} placement={placement} className={cn(allWide && 'admin-wide-hidden', className)}>
      {items.map((item, index) => (
        <Row key={`${index}-${item.kind === 'separator' ? 'separator' : item.label}`} item={item} subject={subject} wide={hidden.has(index)} />
      ))}
    </MenuIsland>
  )
}
