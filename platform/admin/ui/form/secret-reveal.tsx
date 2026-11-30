'use client'

import { useEffect, useId, useState } from 'react'
import { useAdminText } from '../../components/admin-text'
import { AlertBox } from '../alert-box'
import { Button } from '../button'
import { CopyValue } from '../copy-value'
import { Modal } from '../modal'
import { Checkbox } from './checkbox'
import { CopyField } from './copy-field'
import type { SecretRevealData } from './types'

export type SecretRevealProps = SecretRevealData & {
  /** The words of the box to tick, when the app's are better: "I've put it in the password manager". */
  savedLabel?: string
  /** Done: the values leave the island's memory with the dialog. */
  onDone: () => void
}

/**
 * A secret shown once (the admin UI spec, 4.21): a new login, a rotated
 * password, an API token, backup codes. Only a route's answer to the POST
 * that made it ever holds it, and only this dialog ever shows it: never a
 * toast, the address, the browser's storage or a log.
 *
 * Each value is shown in full, in mono, with its Copy, and Copy all puts
 * every one on the clipboard as "label: value" lines. Escape and the
 * backdrop cannot close it until "I've saved it somewhere safe" is ticked,
 * and a reload or a closed tab asks first, since it will not be shown
 * again. Done drops the values.
 */
export function SecretReveal({ title, items, note, savedLabel, onDone }: SecretRevealProps) {
  const { t } = useAdminText()
  const made = useId()
  const [saved, setSaved] = useState(false)
  const [held, setHeld] = useState(false)
  const boxId = `${made}-saved`

  // Leaving early is caught: a reload or a closed tab asks before the value is gone for good.
  useEffect(() => {
    const ask = (event: BeforeUnloadEvent) => {
      event.preventDefault()
      event.returnValue = t('ui.reveal.leave')
    }
    window.addEventListener('beforeunload', ask)
    return () => window.removeEventListener('beforeunload', ask)
  }, [t])

  const all = items.map((item) => `${item.label}: ${item.value}`).join('\n')
  return (
    <Modal
      title={title}
      size="md"
      dismissible={saved}
      onClose={onDone}
      onHeld={() => {
        setHeld(true)
        document.getElementById(boxId)?.focus()
      }}
      footer={
        <Button variant="primary" disabled={!saved} onClick={onDone}>
          {t('ui.reveal.done')}
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        <AlertBox tone="warning" prefix={t('ui.tone.warning')} title={t('ui.reveal.warning')}>
          {t('ui.reveal.clipboard')}
        </AlertBox>
        {note && <p className="text-sm text-pretty text-foreground">{note}</p>}
        <div className="flex flex-col gap-3">
          {items.map((item) => (
            <CopyField key={item.label} label={item.label} value={item.value} mono={item.mono ?? true} />
          ))}
        </div>
        {items.length > 1 && (
          <div className="flex items-center gap-2">
            {/* What Copy all selects where the browser will not copy. Hidden from screen readers, which already heard each value in its CopyField. */}
            <span data-copy-value="" aria-hidden="true" className="sr-only">
              {all}
            </span>
            <CopyValue value={all} name={title} label={t('ui.reveal.copyAll')} />
          </div>
        )}
        <Checkbox
          id={boxId}
          label={savedLabel ?? t('ui.reveal.saved')}
          checked={saved}
          aria-describedby={held && !saved ? `${made}-held` : undefined}
          onChange={(event) => {
            setSaved(event.currentTarget.checked)
            if (event.currentTarget.checked) setHeld(false)
          }}
        />
        {held && !saved && (
          <p id={`${made}-held`} role="alert" className="text-sm font-medium text-danger">
            {t('ui.reveal.copyFirst')}
          </p>
        )}
      </div>
    </Modal>
  )
}
