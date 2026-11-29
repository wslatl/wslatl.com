import { Check, Copy } from 'lucide-react'
import { Button } from './button'
import { CopyBehavior } from './copy-behavior'
import { cn } from '../lib/cn'

export interface CopyButtonLabels {
  copy: string
  copied: string
  /** Said when the browser will not copy: the text is selected instead. */
  copyFailed: string
}

export interface CopyButtonProps {
  /** The text that is copied. It is shown beside the button as plain, selectable text. */
  value: string
  labels: CopyButtonLabels
  /** The large one is for a code that is the point of its block. */
  size?: 'sm' | 'lg'
  className?: string
}

/** The large text steps down a size as it gets longer, so most values still sit beside the button. */
function largeTextSize(length: number): string {
  if (length <= 12) return 'text-2xl'
  if (length <= 16) return 'text-xl'
  return 'text-lg'
}

/**
 * A value (a code, a command, an address) with a Copy button. The value is
 * plain text on the page and selects in one tap, so it can be copied with or
 * without JavaScript; the button only saves the reader the selecting. Screen
 * readers hear "Copied" from a status message, and the button keeps its
 * width while its label changes, so nothing around it moves.
 *
 * A Server Component: the button is markup, and "Copied" is a `data-copied`
 * mark on the wrapper that the classes below read, so the page ships no
 * button code for it. CopyBehavior, one small script however many buttons the
 * page has, makes them work.
 */
export function CopyButton({ value, labels, size = 'sm', className }: CopyButtonProps) {
  return (
    // When the value and the button do not fit on one line, the button moves
    // under the value rather than the value breaking in the middle.
    <div
      data-copy-button=""
      data-copied-label={labels.copied}
      data-failed-label={labels.copyFailed}
      className={cn('group/copy flex min-w-0 flex-wrap items-center gap-2', className)}
    >
      <code
        data-copy-value=""
        translate="no"
        className={cn(
          'min-w-0 font-mono font-semibold tracking-wider break-all text-foreground select-all',
          size === 'lg' ? largeTextSize(value.length) : 'text-sm',
        )}
      >
        {value}
      </code>
      <Button
        type="button"
        variant="outline"
        size={size === 'lg' ? 'default' : 'sm'}
        data-copy=""
        className="ml-auto shrink-0"
      >
        <Copy aria-hidden="true" className="group-data-[copied]/copy:hidden" />
        <Check aria-hidden="true" className="hidden text-link group-data-[copied]/copy:block" />
        {/* Both words take the same cell, so the button is as wide as the
            longer one in every language. "Copy" stays readable to screen
            readers (opacity, not visibility), so the button's name never
            changes under them; the status message below says "Copied". */}
        <span className="grid">
          <span className="col-start-1 row-start-1 group-data-[copied]/copy:opacity-0">
            {labels.copy}
            <span className="sr-only"> {value}</span>
          </span>
          <span aria-hidden="true" className="col-start-1 row-start-1 opacity-0 group-data-[copied]/copy:opacity-100">
            {labels.copied}
          </span>
        </span>
      </Button>
      {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an explicit status role is announced more reliably across screen readers than <output>'s implicit one */}
      <p role="status" data-copy-status="" className="sr-only" />
      <CopyBehavior />
    </div>
  )
}
