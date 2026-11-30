'use client'

import { useEffect, useState } from 'react'
import type { Locale } from '../../i18n/config'
import { relativeTime } from './format'

/** How often a live time is worked out again. */
const every = 30_000

/**
 * A relative time that stays true while the page is open: "3 minutes ago"
 * becomes "4 minutes ago" without a reload. Its first render is the
 * server's own text, so the page the browser builds matches the one it was
 * sent exactly. After that it counts on from the server's clock, by the
 * time this browser has been watching, so a wrong clock in the browser
 * changes nothing. A hidden tab is left alone until it shows again.
 */
export function LiveTime({ iso, serverNow, text, locale }: { iso: string; serverNow: number; text: string; locale: Locale }) {
  const [shown, setShown] = useState(text)
  useEffect(() => {
    const started = Date.now()
    const date = new Date(iso)
    const tick = () => {
      if (document.visibilityState === 'hidden') return
      setShown(relativeTime(date, serverNow + (Date.now() - started), locale))
    }
    const timer = setInterval(tick, every)
    document.addEventListener('visibilitychange', tick)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', tick)
    }
  }, [iso, serverNow, locale])
  return shown
}
