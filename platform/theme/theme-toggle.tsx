'use client'

import { Moon, Sun } from 'lucide-react'
import { THEME_KEY } from './init-script.mjs'
import { buttonVariants } from '../components/button'
import { cn } from '../lib/cn'

/** The theme the page shows now: the one chosen, else the system's. */
function showing(): 'light' | 'dark' {
  const chosen = document.documentElement.dataset.theme
  if (chosen === 'light' || chosen === 'dark') return chosen
  return matchMedia('(prefers-color-scheme: light)').matches ? 'light' : 'dark'
}

/** The other theme, on the page now and, where storage allows, in this browser. */
function toggle() {
  const next = showing() === 'light' ? 'dark' : 'light'
  document.documentElement.dataset.theme = next
  try {
    localStorage.setItem(THEME_KEY, next)
  } catch {
    // A browser that refuses storage still switches for this page.
  }
}

/**
 * Switches between the two themes and remembers the choice in this browser.
 * Both icons are in the markup and CSS shows the one for where the button
 * goes (a sun in dark, a moon in light: styles/surfaces.css), so it needs no
 * state and cannot disagree with the page on first paint. The button is its
 * label: `label` is its accessible name ("Switch theme"), in the page's
 * language. With children it is a row with a visible word, as in the admin's
 * sidebar; give it that row's classes through className.
 */
export function ThemeToggle({ label, className, children }: { label: string; className?: string; children?: React.ReactNode }) {
  const icon = children === undefined ? 'size-[18px]' : 'size-4'
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={children === undefined ? label : undefined}
      className={cn('theme-toggle', children === undefined && buttonVariants({ variant: 'ghost', size: 'icon-sm' }), className)}
    >
      <Sun aria-hidden="true" className={cn('theme-sun shrink-0', icon)} />
      <Moon aria-hidden="true" className={cn('theme-moon shrink-0', icon)} />
      {children}
    </button>
  )
}
