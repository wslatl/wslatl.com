'use client'

import { useContext, useId } from 'react'
import { cn } from '../../../lib/cn'
import { Button, type ButtonVariant } from '../button'
import { menuItem } from '../control'
import { Icon } from '../icon'
import { InlineResultSlot } from '../inline-result'
import { ActionScopeContext, useActionRunner } from './runner'
import type { PostAction } from './types'

export type ActionButtonProps = {
  action: PostAction
  /** button (the default): a Button with its result beside it. menu-item: a Menu's row, which closes its menu as it acts and shows its result beside the menu's button. */
  appearance?: 'button' | 'menu-item'
  /** For a button: secondary unless the action is a danger one, which starts as danger-secondary and confirms with the danger fill. */
  variant?: ButtonVariant
  size?: 'sm' | 'md' | 'lg'
  /** What it acts on, by name, for a failure said above a table: "API". */
  subject?: string
  /** For a choice in a Menu: the one in use now, with its check. */
  current?: boolean
  /** The label's language, when it is not the page's. */
  lang?: string
  className?: string
}

/**
 * A control that runs a post descriptor (the admin UI spec, 4.0): a row's
 * Pause, a header's Retry now, a Menu's Delete. Its confirm, reason and
 * password come first, each a step of one dialog; then the POST, with the
 * control pending; then its result, toast, and the page drawn again or the
 * move. While rows of a table are ticked, a row's own actions wait. An
 * action that cannot run now keeps its place, inactive but focusable, with
 * the reason beside it or, in a Menu, under its label.
 */
export function ActionButton({ action, appearance = 'button', variant, size, subject, current, lang, className }: ActionButtonProps) {
  const made = useId()
  const runner = useActionRunner(action, { subject })
  const scope = useContext(ActionScopeContext)
  const waiting = Boolean(scope?.selecting)
  const reasonId = `${made}-reason`
  const resultId = `${made}-result`

  if (appearance === 'menu-item') {
    const inactive = Boolean(action.disabledReason) || waiting
    return (
      <>
        <button
          type="button"
          data-menu-item=""
          lang={lang}
          aria-disabled={inactive || runner.pending || undefined}
          aria-current={current ? 'true' : undefined}
          aria-describedby={action.disabledReason ? reasonId : undefined}
          onClick={(event) => {
            if (inactive || runner.pending) return
            // The menu closes first, so focus is back on its button before a dialog takes it.
            const menu = event.currentTarget.closest<HTMLElement>('[popover]')
            try {
              menu?.hidePopover()
            } catch {
              // Not open, or no popovers here: nothing to close.
            }
            runner.start()
          }}
          className={cn(menuItem, action.tone === 'danger' && 'text-danger', className)}
        >
          {action.icon ? <Icon name={action.icon} className="mt-0.5" /> : current !== undefined ? <span aria-hidden="true" className="size-4 shrink-0" /> : null}
          <span className="min-w-0 flex-1 text-pretty break-words">
            {action.label}
            {action.disabledReason && (
              <span id={reasonId} className="mt-0.5 block text-[13px]/[18px] font-normal text-muted-foreground">
                {action.disabledReason}
              </span>
            )}
          </span>
          {current && <Icon name="check" className="mt-0.5 text-link" />}
        </button>
        {runner.dialog}
      </>
    )
  }

  return (
    <span className={cn('inline-flex max-w-full flex-col items-start gap-1', className)}>
      <Button
        variant={variant ?? (action.tone === 'danger' ? 'danger-secondary' : 'secondary')}
        size={size}
        icon={action.icon}
        lang={lang}
        pending={runner.pending && !runner.open}
        disabledReason={action.disabledReason}
        aria-disabled={waiting || undefined}
        aria-describedby={runner.ownsResult && runner.result ? resultId : undefined}
        onClick={runner.start}
      >
        {action.label}
      </Button>
      {runner.ownsResult && <InlineResultSlot id={resultId} result={runner.result} />}
      {runner.dialog}
    </span>
  )
}
