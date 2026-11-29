import { ChevronDown, LogIn, UserPlus } from 'lucide-react'
import { buttonVariants } from '@/platform/components/button'
import { cn } from '@/lib/utils'
import type { PortalLink } from '@/data/nav'

interface LoginMenuProps {
  portals: PortalLink[]
  requestAccess: PortalLink
  labels: { login: string; clientPanels: string; newTab: string }
}

const item =
  'flex items-center gap-2.5 rounded-md px-2.5 py-2 text-sm transition-colors hover:bg-accent hover:text-accent-foreground focus-visible:bg-accent focus-visible:text-accent-foreground [&_svg]:shrink-0 [&_svg]:text-muted-foreground'

/**
 * Header menu listing every client panel. A native <details>, so it opens
 * and closes with a click or the keyboard and needs no script of its own:
 * it is a Server Component, and the Radix menu it replaces was about 100 kB
 * of script on every page. The kit's header closes it on Escape and when
 * focus leaves it (the data-header-menu attribute), as for its own app
 * switcher; every choice is a plain link.
 */
export function LoginMenu({ portals, requestAccess, labels }: LoginMenuProps) {
  return (
    <details data-header-menu="" className="group relative">
      <summary
        className={cn(
          buttonVariants({ variant: 'outline', size: 'sm' }),
          'cursor-pointer list-none [&::-webkit-details-marker]:hidden',
        )}
      >
        <LogIn aria-hidden="true" className="size-3.5" />
        {labels.login}
        <ChevronDown aria-hidden="true" className="size-3.5 opacity-70 transition-transform group-open:rotate-180" />
      </summary>
      {/* On a phone the panel is as wide as the screen allows, under the bar, so it never runs off the left edge. */}
      <div className="absolute top-full right-0 z-50 mt-1.5 w-72 rounded-lg border bg-popover p-1.5 text-popover-foreground shadow-xl shadow-black/50 max-sm:fixed max-sm:top-[4.25rem] max-sm:right-4 max-sm:left-4 max-sm:w-auto">
        <p className="px-2.5 pt-1.5 pb-1 text-xs font-medium text-muted-foreground">{labels.clientPanels}</p>
        <ul>
          {portals.map((link) => (
            <li key={link.href}>
              <a href={link.href} target="_blank" rel="noopener noreferrer" className={cn(item, 'flex-col items-start gap-0.5')}>
                <span className="font-medium text-foreground">{link.label}</span>
                <span className="text-xs text-muted-foreground">
                  <span className="sr-only">: </span>
                  {link.description}
                  <span className="sr-only">{labels.newTab}</span>
                </span>
              </a>
            </li>
          ))}
        </ul>
        <div className="-mx-1.5 my-1.5 h-px bg-border" />
        <a href={requestAccess.href} target="_blank" rel="noopener noreferrer" className={item}>
          <UserPlus aria-hidden="true" className="size-4" />
          <span className="flex flex-col">
            <span className="font-medium text-foreground">{requestAccess.label}</span>
            <span className="text-xs text-muted-foreground">
              <span className="sr-only">: </span>
              {requestAccess.description}
              <span className="sr-only">{labels.newTab}</span>
            </span>
          </span>
        </a>
      </div>
    </details>
  )
}
