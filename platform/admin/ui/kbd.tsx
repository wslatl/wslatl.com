'use client'

import { useSyncExternalStore } from 'react'
import { cn } from '../../lib/cn'
import { useAdminText } from '../components/admin-text'

export type KbdKey = 'mod' | 'shift' | 'alt' | 'enter' | 'escape' | (string & {})

export type KbdProps = {
  /** The keys, in order: ['mod', 's'] is Ctrl S, or Command S on an Apple system. */
  keys: readonly KbdKey[]
  className?: string
}

const named = ['mod', 'shift', 'alt', 'enter', 'escape'] as const
type Named = (typeof named)[number]
const isNamed = (key: string): key is Named => (named as readonly string[]).includes(key)

/** Whether the browser runs on an Apple system, where mod is Command. */
function onApple(): boolean {
  const data = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData
  return /mac|iphone|ipad|ipod/i.test(data?.platform ?? navigator.platform ?? '')
}

/** The system never changes while the page is open: nothing to listen to. */
const unchanging = () => () => {}

/**
 * A keyboard shortcut, shown where it works (the admin UI spec, 4.58):
 * "Save changes" with Ctrl S. Each key a chip on the Fill, the names
 * spoken in words for screen readers ("Control S"); the chips themselves
 * are hidden from them. mod reads Ctrl from the server; once the page's
 * script starts it becomes the Command sign on an Apple system. Never
 * shown to a touch screen, where there is no keyboard to press it on.
 */
export function Kbd({ keys, className }: KbdProps) {
  const { t } = useAdminText()
  // Ctrl from the server and while the page starts, then Command on an Apple system.
  const apple = useSyncExternalStore(unchanging, onApple, () => false)
  const shown = (key: string) => (isNamed(key) ? (key === 'mod' && apple ? t('ui.keys.modApple') : t(`ui.keys.${key}`)) : key.toUpperCase())
  const spoken = (key: string) => (isNamed(key) ? (key === 'mod' && apple ? t('ui.keys.modAppleSpoken') : t(`ui.keys.${key}Spoken`)) : key.toUpperCase())
  return (
    <span className={cn('inline-flex items-center gap-1 pointer-coarse:hidden', className)}>
      <span className="sr-only">{keys.map(spoken).join(' ')}</span>
      {keys.map((key, at) => (
        <kbd key={`${key}-${at}`} aria-hidden="true" className="inline-flex min-w-6 items-center justify-center rounded-md border bg-muted px-1.5 font-mono text-xs leading-5 text-muted-foreground">
          {shown(key)}
        </kbd>
      ))}
    </span>
  )
}
