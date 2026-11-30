'use client'

import { useState } from 'react'
import { IconButton } from './icon-button'

/**
 * An alert the owner may put away, with its Dismiss button at its top
 * right. Gone for this view of the page only: it comes back on the next
 * one, since it was only ever news, never a problem. The alert's own text
 * keeps clear of the button.
 */
export function Dismissible({ label, children }: { label: string; children: React.ReactNode }) {
  const [shown, setShown] = useState(true)
  if (!shown) return null
  return (
    <div className="relative">
      {children}
      <div className="absolute top-1.5 right-1.5 print:hidden">
        <IconButton icon="x" label={label} size="sm" tooltip={false} onClick={() => setShown(false)} />
      </div>
    </div>
  )
}
