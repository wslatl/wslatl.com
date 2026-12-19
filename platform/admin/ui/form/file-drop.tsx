'use client'

import { useEffect, useId, useState } from 'react'
import { cn } from '../../../lib/cn'
import { useAdminText } from '../../components/admin-text'
import { formatBytes } from '../format'
import { Icon } from '../icon'
import { acceptList, fileProblem } from './file-check'

export type FileDropProps = {
  /** What the box says to do: "Upload a .md or .mdx file". "Choose a file" by default. */
  label?: string
  /** The extensions it takes: [".md", ".mdx"] or ".md,.mdx". */
  accept: string | readonly string[]
  maxBytes: number
  /** The chosen file, read as text in the browser. The page does the sending. */
  onFile: (file: { name: string; text: string }) => void
  /** The server's refusal of the last file, shown in the box with its name. The page clears it when it sends the next. */
  refused?: { name: string; reason: string } | null
  /** While a save runs. */
  disabled?: boolean
  id?: string
  className?: string
}

/**
 * Somewhere to drop one file, which also works with a click and a keyboard
 * (the admin UI spec, 4.45). The whole box is a label for a hidden file
 * input. The browser checks type and size first so a phone does not wait on
 * a refusal; the server checks again and its reason is shown here. With no
 * pointer to drag with, it is a plain "Choose a file" button. Works outside
 * a Form: the file goes to onFile and nowhere else.
 */
export function FileDrop({ label, accept, maxBytes, onFile, refused, disabled = false, id, className }: FileDropProps) {
  const { t, locale } = useAdminText()
  const made = useId()
  const inputId = id ?? `${made}-file`
  const [over, setOver] = useState(false)
  const [reading, setReading] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)
  const types = acceptList(accept)
  const typeText = types.join(', ')
  const rules = t('ui.file.rules', { types: typeText, size: formatBytes(maxBytes, locale) })

  // A file dropped outside the box would be opened by the browser in place of the admin.
  useEffect(() => {
    const hasFiles = (event: DragEvent) => event.dataTransfer?.types.includes('Files')
    const stop = (event: DragEvent) => {
      if (hasFiles(event)) event.preventDefault()
    }
    window.addEventListener('dragover', stop)
    window.addEventListener('drop', stop)
    return () => {
      window.removeEventListener('dragover', stop)
      window.removeEventListener('drop', stop)
    }
  }, [])

  async function take(file: File | undefined) {
    if (!file || disabled) return
    const problem = fileProblem(file, accept, maxBytes)
    if (problem === 'type') return setError(t('ui.file.wrongType', { name: file.name, types: typeText }))
    if (problem === 'empty') return setError(t('ui.file.empty', { name: file.name }))
    if (problem === 'size') return setError(t('ui.file.tooBig', { name: file.name, size: formatBytes(file.size, locale), max: formatBytes(maxBytes, locale) }))
    setError(null)
    setReading(file.name)
    try {
      onFile({ name: file.name, text: await file.text() })
    } catch {
      setError(t('ui.file.unreadable', { name: file.name }))
    } finally {
      setReading(null)
    }
  }

  const problem = error ?? (refused ? t('ui.file.refused', { name: refused.name, reason: refused.reason }) : null)
  const errorId = `${inputId}-error`
  return (
    <div className={cn('flex min-w-0 flex-col gap-2', className)}>
      {/* oxlint-disable-next-line jsx-a11y/no-noninteractive-element-interactions -- dropping is an extra way in; the label itself is the click and keyboard path to the file input */}
      <label
        htmlFor={inputId}
        data-over={over ? '' : undefined}
        onDragOver={(event) => {
          if (disabled || !event.dataTransfer.types.includes('Files')) return
          event.preventDefault()
          setOver(true)
        }}
        onDragLeave={() => setOver(false)}
        onDrop={(event) => {
          event.preventDefault()
          setOver(false)
          void take(event.dataTransfer.files[0])
        }}
        className={cn(
          'flex min-h-11 min-w-0 cursor-pointer flex-col items-center gap-2 rounded-md border-2 border-dashed border-input px-4 py-5 text-center text-sm transition-control',
          'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring',
          // A phone has nothing to drag with: no dashed drop target, just the button.
          'pointer-coarse:border-0 pointer-coarse:p-0',
          !disabled && 'hover:border-muted-foreground',
          over && 'border-link bg-link/12',
          disabled && 'cursor-not-allowed opacity-45',
        )}
      >
        <input
          id={inputId}
          type="file"
          accept={types.join(',')}
          disabled={disabled}
          aria-describedby={problem ? `${inputId}-rules ${errorId}` : `${inputId}-rules`}
          aria-invalid={problem ? true : undefined}
          onChange={(event) => {
            void take(event.currentTarget.files?.[0])
            // The same file chosen again must still count as a choice.
            event.currentTarget.value = ''
          }}
          className="sr-only"
        />
        <span className="inline-flex min-h-10 items-center gap-2 font-semibold pointer-coarse:min-h-11 pointer-coarse:w-full pointer-coarse:justify-center pointer-coarse:rounded-md pointer-coarse:border pointer-coarse:border-input pointer-coarse:bg-field">
          <Icon name="file-up" />
          {over ? t('ui.file.dropping') : (label ?? t('ui.file.choose'))}
        </span>
        <span className="text-muted-foreground pointer-coarse:hidden">{t('ui.file.drop')}</span>
      </label>
      <p id={`${inputId}-rules`} className="text-[13px]/[18px] text-muted-foreground">
        {rules}
      </p>
      {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an explicit status role is announced more reliably across screen readers than <output>'s implicit one */}
      <p role="status" className="text-sm text-muted-foreground">
        {reading ? t('ui.file.reading', { name: reading }) : ''}
      </p>
      {problem && (
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an explicit alert role is announced more reliably across screen readers
        <p id={errorId} role="alert" className="flex items-start gap-2 text-sm text-danger">
          <Icon name="circle-alert" className="mt-0.5" />
          <span className="min-w-0 break-words">{problem}</span>
        </p>
      )}
    </div>
  )
}
