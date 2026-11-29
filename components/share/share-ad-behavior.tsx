'use client'

import { useEffect } from 'react'

/** How long "Copied" stays before the button goes back to "Copy". */
const COPIED_MS = 2500

const timers = new WeakMap<HTMLElement, ReturnType<typeof setTimeout>>()

function setStatus(root: HTMLElement, text: string) {
  for (const status of root.querySelectorAll('[data-share-status]')) status.textContent = text
}

function selectText(pre: HTMLElement | null) {
  const selection = window.getSelection()
  if (!pre || !selection) return
  const range = document.createRange()
  range.selectNodeContents(pre)
  selection.removeAllRanges()
  selection.addRange(range)
}

async function copyAd(root: HTMLElement) {
  const pre = root.querySelector<HTMLElement>('pre')
  const dialog = root.querySelector('dialog')
  clearTimeout(timers.get(root))
  try {
    await navigator.clipboard.writeText(pre?.textContent ?? '')
    root.dataset.copied = ''
    setStatus(root, root.dataset.copiedLabel ?? '')
  } catch {
    // No clipboard here: open the preview with the text selected, so it can be copied by hand.
    delete root.dataset.copied
    if (dialog && !dialog.open) dialog.showModal()
    selectText(pre)
    setStatus(root, root.dataset.failedLabel ?? '')
  }
  timers.set(
    root,
    setTimeout(() => {
      delete root.dataset.copied
      setStatus(root, '')
    }, COPIED_MS),
  )
}

async function shareAd(root: HTMLElement) {
  try {
    await navigator.share({ text: root.querySelector('pre')?.textContent ?? '' })
  } catch {
    // Closing the share sheet is not an error worth showing.
  }
}

function onClick(event: MouseEvent) {
  if (!(event.target instanceof Element)) return
  const root = event.target.closest<HTMLElement>('[data-share-ad]')
  if (!root) return
  // A click on the dim backdrop lands on the dialog itself, not on its content.
  if (event.target instanceof HTMLDialogElement) return event.target.close()
  const action = event.target.closest<HTMLElement>('[data-share]')?.dataset.share
  if (action === 'copy') void copyAd(root)
  else if (action === 'preview') root.querySelector('dialog')?.showModal()
  else if (action === 'share') void shareAd(root)
  else if (action === 'close') root.querySelector('dialog')?.close()
}

let mounted = 0

/**
 * What the share buttons do (components/share/share-ad.tsx), for every ad on
 * the page: copy, preview, share and close, from one click listener on the
 * document. It renders nothing and imports nothing but React, so the page
 * ships a kilobyte for it however many ads it has. The buttons are real
 * buttons on the server; without this script they do nothing, and the ad's
 * text is still in the page.
 */
export function ShareAdBehavior() {
  useEffect(() => {
    if (mounted++ === 0) document.addEventListener('click', onClick)
    // The share button waits until the browser turns out to support sharing.
    if (typeof navigator.share === 'function') {
      for (const button of document.querySelectorAll<HTMLElement>('[data-share="share"]')) button.hidden = false
    }
    return () => {
      if (--mounted === 0) document.removeEventListener('click', onClick)
    }
  }, [])
  return null
}
