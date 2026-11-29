import { useId } from 'react'
import { Check, Copy, Share2 } from 'lucide-react'
import { Button } from '@/platform/components/button'
import { ShareAdBehavior } from '@/components/share/share-ad-behavior'
import type { ShareLabels } from '@/lib/share'
import { cn } from '@/lib/utils'

interface ShareAdProps {
  /** The finished ad, built on the server (lib/share.ts). Preview, copy and share all use this exact text. */
  text: string
  labels: ShareLabels
  /** The copy button: the blue one where the ad is the point of the page, an outline where it sits quietly. */
  variant?: 'default' | 'outline'
  size?: 'default' | 'sm'
  className?: string
}

/**
 * Copies a Discord ad to the clipboard. A Preview button shows the exact text
 * in a dialog first, and phones that can share get a Share button too. The
 * copy button is the main action. "Copied" is announced to screen readers
 * from a status message, and both words share one cell so the button never
 * changes width.
 *
 * A Server Component: the buttons, the dialog and the text are all markup,
 * and "Copied" is a data-copied mark on the wrapper that the classes below
 * read, so the page ships no button code for them. One script for the whole
 * page (share-ad-behavior.tsx) makes the buttons work.
 */
export function ShareAd({ text, labels, variant = 'outline', size = 'default', className }: ShareAdProps) {
  const titleId = useId()
  const hintId = useId()

  return (
    <div
      data-share-ad=""
      data-copied-label={labels.copied}
      data-failed-label={labels.copyFailed}
      className={cn('group/ad flex min-w-0 flex-wrap items-center gap-2', className)}
    >
      <Button type="button" variant={variant} size={size} data-share="copy">
        <Copy aria-hidden="true" className="group-data-[copied]/ad:hidden" />
        <Check aria-hidden="true" className="hidden group-data-[copied]/ad:block" />
        <span className="grid">
          <span className="col-start-1 row-start-1 group-data-[copied]/ad:opacity-0">{labels.copy}</span>
          <span aria-hidden="true" className="col-start-1 row-start-1 opacity-0 group-data-[copied]/ad:opacity-100">
            {labels.copied}
          </span>
        </span>
      </Button>
      <Button type="button" variant="ghost" size={size} data-share="preview">
        {labels.preview}
      </Button>
      {/* Shown by the script once the browser turns out to support sharing, so nothing shifts on the way. */}
      <Button type="button" variant="ghost" size={size} data-share="share" hidden>
        <Share2 aria-hidden="true" />
        {labels.share}
      </Button>
      {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an explicit status role is announced more reliably across screen readers than <output>'s implicit one */}
      <p role="status" data-share-status="" className="sr-only" />

      {/* The click only closes on the dim backdrop, as a convenience: Escape and the Close button do the same from the keyboard. */}
      <dialog
        aria-labelledby={titleId}
        aria-describedby={hintId}
        className="m-auto max-h-[calc(100dvh-2rem)] w-[min(34rem,calc(100vw-2rem))] overflow-y-auto rounded-2xl border bg-background p-5 text-foreground backdrop:bg-black/60 sm:p-6"
      >
        <h2 id={titleId} className="text-lg font-semibold tracking-tight">
          {labels.previewTitle}
        </h2>
        <p id={hintId} className="mt-1 text-sm leading-relaxed text-muted-foreground">
          {labels.previewHint}
        </p>
        <pre
          // Focusable so the keyboard can scroll a long ad.
          // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex
          tabIndex={0}
          className="mt-4 max-h-[50dvh] overflow-auto rounded-lg border bg-card/40 p-3 font-sans text-sm leading-relaxed break-words whitespace-pre-wrap"
        >
          {text}
        </pre>
        <div className="mt-5 flex flex-wrap items-center justify-end gap-2">
          <Button type="button" variant="outline" data-share="close">
            {labels.close}
          </Button>
          <Button type="button" data-share="copy">
            <Copy aria-hidden="true" className="group-data-[copied]/ad:hidden" />
            <Check aria-hidden="true" className="hidden group-data-[copied]/ad:block" />
            <span className="group-data-[copied]/ad:hidden">{labels.copy}</span>
            <span className="hidden group-data-[copied]/ad:inline">{labels.copied}</span>
          </Button>
        </div>
        {/* An open modal dialog makes the page behind it inert, the status line above included, so the dialog announces its own. */}
        {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- as above */}
        <p role="status" data-share-status="" className="sr-only" />
      </dialog>
      <ShareAdBehavior />
    </div>
  )
}
