'use client'

import { useEffect } from 'react'
import { Button } from '../../components/button'

const start = '/admin/api/login'

/**
 * The way to WSLATL Access. It goes there by itself (`auto`), so someone
 * signed in there never has to press anything, but not after signing out or
 * a sign-in that failed, which would only go round again. A plain link, not
 * Next's, which would fetch the address ahead of time.
 */
export function AccessSignIn({ auto, label }: { auto: boolean; label: string }) {
  useEffect(() => {
    if (auto) window.location.replace(start)
  }, [auto])
  return (
    <Button asChild className="mt-6 h-11 w-full">
      <a href={start}>{label}</a>
    </Button>
  )
}
