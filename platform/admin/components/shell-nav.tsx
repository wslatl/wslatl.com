'use client'

import { createContext, useContext } from 'react'
import { usePathname } from 'next/navigation'
import { activeHref } from '../nav'

/** A page of the sidebar, with its words in the admin's language, as the shell hands them to the page area. */
export type ShellPage = { href: string; label: string; exact?: boolean }

const ShellNavContext = createContext<readonly ShellPage[]>([])

/**
 * The sidebar's pages, for the parts of the page area that name the page
 * before it has said its own name: a loading skeleton's heading is the
 * label of the row being opened, so the frame of the next page shows at
 * once, with its real title.
 */
export function ShellNavProvider({ pages, children }: { pages: readonly ShellPage[]; children: React.ReactNode }) {
  return <ShellNavContext value={pages}>{children}</ShellNavContext>
}

/** The label of the sidebar row the address belongs to, as the sidebar lights it, or null for a page outside the nav. */
export function useNavLabel(): string | null {
  const pages = useContext(ShellNavContext)
  const href = activeHref(usePathname() ?? '/', pages)
  return pages.find((page) => page.href === href)?.label ?? null
}

/** That label as text, or the fallback for a page outside the nav. */
export function NavLabel({ fallback }: { fallback: string }) {
  return useNavLabel() ?? fallback
}
