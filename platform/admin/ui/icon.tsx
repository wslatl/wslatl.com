import { cn } from '../../lib/cn'
import { isIconName, uiIcons, type IconName } from '../icons'

/**
 * One of the kit's icons, by its name, at 16px unless a size class says
 * otherwise. Always hidden from screen readers: an icon never carries a
 * meaning alone, so whatever it stands for is in words beside it. A name
 * the kit does not have draws nothing, so a name that came from data can
 * never break the page.
 */
export function Icon({ name, className }: { name: IconName; className?: string }) {
  if (!isIconName(name)) return null
  const Glyph = uiIcons[name]
  return <Glyph aria-hidden="true" className={cn('size-4 shrink-0', className)} />
}
