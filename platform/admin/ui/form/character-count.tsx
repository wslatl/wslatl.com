'use client'

import { useEffect, useState } from 'react'
import { cn } from '../../../lib/cn'
import { useAdminText } from '../../components/admin-text'
import { type } from '../type'

/**
 * "120 of 500 characters" under a field, or "20 characters too many" in
 * the danger tone once past the limit; the text stays as typed, never cut
 * short. The line is part of the field's description, so a screen reader
 * hears the limit with the field; as the owner types, it is spoken only
 * once 90% is used, and only after a pause, never at every key.
 */
export function CharacterCount({ id, length, max }: { id: string; length: number; max: number }) {
  const { t } = useAdminText()
  const over = length - max
  const line = over > 0 ? t('ui.count.over', { over }) : t('ui.count.of', { count: length, max })
  const near = length >= Math.ceil(max * 0.9)
  const [spoken, setSpoken] = useState('')
  useEffect(() => {
    if (!near) return
    const timer = setTimeout(() => setSpoken(line), 500)
    return () => clearTimeout(timer)
  }, [near, line])
  return (
    <>
      <p id={id} className={cn(type.help, 'mt-1.5 tabular-nums', over > 0 && 'font-medium text-danger')}>
        {line}
      </p>
      <p aria-live="polite" className="sr-only">
        {near && spoken === line ? spoken : ''}
      </p>
    </>
  )
}
