'use client'

import { useEffect } from 'react'

/**
 * The shell's one Escape listener for tooltips (WCAG 1.4.13): Escape hides
 * every open tooltip without moving the pointer or focus, until the
 * pointer moves or focus changes. The tooltips themselves are CSS
 * (admin.css), which reads the mark this sets on <html>.
 */
export function TooltipEscape() {
  useEffect(() => {
    const root = document.documentElement
    const hide = (event: KeyboardEvent) => {
      if (event.key === 'Escape') root.setAttribute('data-tips-hidden', '')
    }
    const show = () => {
      if (root.hasAttribute('data-tips-hidden')) root.removeAttribute('data-tips-hidden')
    }
    document.addEventListener('keydown', hide)
    document.addEventListener('pointermove', show, { passive: true })
    document.addEventListener('focusin', show)
    return () => {
      document.removeEventListener('keydown', hide)
      document.removeEventListener('pointermove', show)
      document.removeEventListener('focusin', show)
    }
  }, [])
  return null
}
