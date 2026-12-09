'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { LogOut } from 'lucide-react'
import { Button } from '../../components/button'
import { useAdminText } from './admin-text'

/**
 * Posts to the sign-out route, then goes to the sign-in page. Both
 * addresses come from the app's check: the kit's own routes for the shared
 * password, the app's for its own accounts. When the route does not answer
 * with a 2xx, the session may still be live (a shared computer), so it stays
 * on the page and says the sign-out did not happen.
 */
export function SignOut({ action = '/admin/api/logout', then = '/admin/login', className }: { action?: string; then?: string; className?: string }) {
  const router = useRouter()
  const { t } = useAdminText()
  const [busy, setBusy] = useState(false)
  const [failed, setFailed] = useState(false)

  async function signOut() {
    setBusy(true)
    setFailed(false)
    const done = await fetch(action, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' }).then(
      (response) => response.ok,
      () => false,
    )
    if (!done) {
      setFailed(true)
      setBusy(false)
      return
    }
    router.replace(then)
    router.refresh()
  }

  return (
    <>
      <Button variant="ghost" size="sm" onClick={signOut} disabled={busy} className={className}>
        <LogOut aria-hidden="true" />
        {busy ? t('shell.signingOut') : t('shell.signOut')}
      </Button>
      {/* Always in the page, so a screen reader hears a failed sign-out as it happens. */}
      <p role="alert" className="px-3 text-xs font-medium text-danger empty:hidden">
        {failed ? t('shell.signOutFailed') : ''}
      </p>
    </>
  )
}
