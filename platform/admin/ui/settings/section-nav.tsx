'use client'

import { useEffect, useState } from 'react'
import { cn } from '../../../lib/cn'

/**
 * The "On this page" links of a settings page, with the section in view
 * marked as the current place. Without script they are plain anchors that
 * still take the owner there; with it, the section nearest the top of the
 * window is the current one, for the eye and for screen readers
 * (aria-current="location").
 */
export function SectionNav({ label, sections }: { label: string; sections: readonly { id: string; title: string }[] }) {
  const [current, setCurrent] = useState<string | null>(sections[0]?.id ?? null)
  useEffect(() => {
    const found = sections.map((section) => document.getElementById(section.id)).filter((element): element is HTMLElement => element !== null)
    if (found.length === 0 || typeof IntersectionObserver === 'undefined') return
    const seen = new Map<string, boolean>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) seen.set(entry.target.id, entry.isIntersecting)
        const first = found.find((element) => seen.get(element.id))
        if (first) setCurrent(first.id)
      },
      // The band a third of the way down the window: the section crossing it is the one being read.
      { rootMargin: '0px 0px -66% 0px' },
    )
    for (const element of found) observer.observe(element)
    return () => observer.disconnect()
  }, [sections])
  return (
    <nav aria-label={label} className="print:hidden">
      <p aria-hidden="true" className="mb-2 text-xs font-semibold tracking-wide text-subtle-foreground uppercase">
        {label}
      </p>
      <ul className="flex flex-col gap-0.5 border-l">
        {sections.map((section) => (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              aria-current={current === section.id ? 'location' : undefined}
              onClick={() => setCurrent(section.id)}
              className={cn(
                '-ml-px block border-l-2 border-transparent py-1.5 pr-2 pl-3 text-sm text-pretty text-muted-foreground transition-control hover:text-foreground focus-visible:outline-offset-[-2px]',
                'aria-[current=location]:border-link aria-[current=location]:font-medium aria-[current=location]:text-foreground',
              )}
            >
              {section.title}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
