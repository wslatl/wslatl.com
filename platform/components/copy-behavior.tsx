'use client'

import { useEffect } from 'react'

/** How long "Copied" stays before the button goes back to "Copy". */
const COPIED_MS = 2500

const timers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>()

async function copyValue(root: HTMLElement) {
  const value = root.querySelector<HTMLElement>('[data-copy-value]')
  const status = root.querySelector('[data-copy-status]')
  clearTimeout(timers.get(root))
  try {
    await navigator.clipboard.writeText(value?.textContent ?? '')
    root.dataset.copied = ''
    if (status) status.textContent = root.dataset.copiedLabel ?? ''
  } catch {
    // Without a clipboard the value itself is selected, so the reader can copy it.
    delete root.dataset.copied
    const selection = window.getSelection()
    if (value && selection) {
      const range = document.createRange()
      range.selectNodeContents(value)
      selection.removeAllRanges()
      selection.addRange(range)
    }
    if (status) status.textContent = root.dataset.failedLabel ?? ''
  }
  timers.set(
    root,
    setTimeout(() => {
      delete root.dataset.copied
      if (status) status.textContent = ''
    }, COPIED_MS),
  )
}

function onClick(event: MouseEvent) {
  if (!(event.target instanceof Element) || !event.target.closest('[data-copy]')) return
  const root = event.target.closest<HTMLElement>('[data-copy-button]')
  if (root) void copyValue(root)
}

let mounted = 0

/**
 * What CopyButton's button does, for every one on the page, from one click
 * listener on the document. It renders nothing and imports nothing but
 * React: the buttons themselves are server markup, so a page with fifty
 * codes ships the same few lines as a page with one. Without it the button
 * does nothing and the value is still plain text that selects in one tap.
 */
export function CopyBehavior() {
  useEffect(() => {
    if (mounted++ === 0) document.addEventListener('click', onClick)
    return () => {
      if (--mounted === 0) document.removeEventListener('click', onClick)
    }
  }, [])
  return null
}
