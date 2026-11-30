'use client'

import { useAdminText } from '../components/admin-text'

/**
 * " (opens in a new tab)" for screen readers, after a link that opens one,
 * in the language of the nearest page. A client component, so a button
 * drawn on either side, a server page's or a client island's, can say it.
 */
export function NewTabNote() {
  const { t } = useAdminText()
  return <span className="sr-only">{t('newTab')}</span>
}
