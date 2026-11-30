'use client'

import { cn } from '../../lib/cn'
import { useAdminText } from '../components/admin-text'
import { useNavLabel } from '../components/shell-nav'
import { type } from './type'

/**
 * A loading page's real heading, drawn at once: the title the page gave,
 * or else the label of the sidebar row being opened, which the shell
 * already holds, so the click shows the next page's name before the server
 * answers. Screen readers hear "Loading Monitors" once. A page outside the
 * nav has no name to show yet, and its heading says it is loading.
 */
export function SkeletonHeading({ title }: { title?: string }) {
  const { t } = useAdminText()
  const fromNav = useNavLabel()
  const name = title ?? fromNav
  return (
    <div className="flex flex-col gap-2">
      <h1 tabIndex={-1} className={cn(type.title, 'outline-none', name === null && 'sr-only')}>
        {name ?? t('ui.loadingPage')}
      </h1>
      {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an explicit status role is announced more reliably across screen readers than <output>'s implicit one */}
      <p role="status" className="sr-only">
        {name === null ? t('ui.loadingPage') : t('ui.loading', { what: name })}
      </p>
    </div>
  )
}
