'use client'

import { cn } from '../../lib/cn'
import { useAdminText } from '../components/admin-text'
import { inlineLink } from './control'
import { Icon } from './icon'
import { errorCount, safeHelpHref, sortIssues, warningCount, type Issue } from './issue-count'
import { NewTabNote } from './new-tab-note'
import { tones } from './tone'

export type IssueListProps = {
  issues: readonly Issue[]
  /** A check is running: the last list stays, dimmed, with a spinner. */
  busy?: boolean
  /** The region's name; "Checks" in the admin's language by default. */
  title?: string
  /** One "What this means" link for the whole list, such as the writing guide. */
  helpHref?: string
  helpLabel?: string
  /** Puts the caret at the issue's line. Go to shows only for an issue with a line, and only when this is given. */
  onGoTo?: (issue: Issue) => void
  className?: string
}

/**
 * The checks of a long text, live (the admin UI spec, 4.49): errors first
 * ("Problem"), then warnings ("Warning"), each in the order given. The count
 * is the one status line and is the only part spoken when it changes, so a
 * screen reader hears "2 problems, 1 warning" and not every message. Count
 * with errorCount from ./issue-count for the save bar, so the bar and this
 * list never disagree.
 */
export function IssueList({ issues, busy = false, title, helpHref, helpLabel, onGoTo, className }: IssueListProps) {
  const { t } = useAdminText()
  const sorted = sortIssues(issues)
  const heading = title ?? t('ui.issues.title')
  const passes = sorted.length === 0 && !busy
  const counts = t('ui.issues.summary', { errors: errorCount(issues), warnings: warningCount(issues) })
  return (
    <section aria-label={heading} aria-busy={busy} className={cn('flex min-w-0 flex-col gap-2', className)}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <h3 className="text-sm font-semibold">{heading}</h3>
        {/* oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an explicit status role is announced more reliably across screen readers than <output>'s implicit one */}
        <p role="status" className={cn('flex items-center gap-1.5 text-sm tabular-nums', passes ? tones.success.text : 'text-muted-foreground')}>
          {passes && <Icon name={tones.success.icon} />}
          {passes ? t('ui.issues.pass') : sorted.length > 0 ? counts : ''}
        </p>
        {busy && (
          <span className="flex items-center gap-1.5 text-sm text-muted-foreground">
            <Icon name="loader-circle" className="animate-spin" />
            {t('ui.issues.checking')}
          </span>
        )}
      </div>
      {sorted.length > 0 && (
        <ul className={cn('flex flex-col gap-2', busy && 'opacity-60')}>
          {sorted.map((issue, at) => {
            const look = issue.level === 'error' ? tones.danger : tones.warning
            const word = t(issue.level === 'error' ? 'ui.issues.problem' : 'ui.issues.warning')
            return (
              <li key={at} data-severity={issue.level} className="flex min-w-0 flex-col gap-1 text-sm sm:flex-row sm:items-start sm:gap-3">
                <span className="flex min-w-0 flex-1 items-start gap-2">
                  <Icon name={look.icon} className={cn('mt-0.5', look.text)} />
                  <span className="min-w-0 text-pretty break-words">
                    <span className={cn('font-semibold', look.text)}>{word}</span>
                    <span className="sr-only">: </span> {issue.message}
                  </span>
                </span>
                <span className="flex flex-wrap items-center gap-x-3 gap-y-1 pl-6 sm:pl-0">
                  {issue.line !== undefined && (
                    <span className="text-muted-foreground">{t('ui.issues.line', { line: issue.line })}</span>
                  )}
                  {issue.line !== undefined && onGoTo && (
                    <button
                      type="button"
                      aria-label={t('ui.issues.goToNamed', { message: issue.message })}
                      onClick={() => onGoTo(issue)}
                      className={cn(inlineLink, 'inline-flex min-h-6 items-center font-medium pointer-coarse:min-h-11')}
                    >
                      {t('ui.issues.goTo')}
                    </button>
                  )}
                  {safeHelpHref(issue.helpHref) && <HelpLink href={safeHelpHref(issue.helpHref) ?? ''} label={helpLabel ?? t('ui.issues.help')} />}
                </span>
              </li>
            )
          })}
        </ul>
      )}
      {safeHelpHref(helpHref) && <HelpLink href={safeHelpHref(helpHref) ?? ''} label={helpLabel ?? t('ui.issues.help')} />}
    </section>
  )
}

/** Opens in a new tab, so the text being edited stays where it is. */
function HelpLink({ href, label }: { href: string; label: string }) {
  return (
    <a href={href} target="_blank" rel="noopener noreferrer" className={cn(inlineLink, 'inline-flex min-h-6 items-center self-start pointer-coarse:min-h-11')}>
      {label}
      <NewTabNote />
    </a>
  )
}
