/**
 * The checks of a long text (the admin UI spec, 4.49), and the one count of
 * them. A save bar that says why Save is off and the IssueList above it both
 * call errorCount, so they can never disagree about how many problems stand.
 */
export type Issue = {
  level: 'error' | 'warning'
  /** Plain words, as the page wants them said. */
  message: string
  /** Where it is, when the check knows. Go to shows only with it. */
  line?: number
  /** This rule's own "What this means" page, when it has one. */
  helpHref?: string
}

/** Errors first, then warnings, each level in the order given. */
export function sortIssues<T extends Pick<Issue, 'level'>>(issues: readonly T[]): T[] {
  return [...issues.filter((issue) => issue.level === 'error'), ...issues.filter((issue) => issue.level !== 'error')]
}

/** How many problems stand: what the save bar and the list both say. */
export function errorCount(issues: readonly Pick<Issue, 'level'>[]): number {
  return issues.filter((issue) => issue.level === 'error').length
}

export function warningCount(issues: readonly Pick<Issue, 'level'>[]): number {
  return issues.length - errorCount(issues)
}

/** A help link the list may draw: relative, or http or https. Never javascript: or another scheme. */
export function safeHelpHref(url: unknown): string | null {
  if (typeof url !== 'string' || url === '' || url.startsWith('//') || url.includes('\\') || url.charCodeAt(0) <= 32 || [...url].some((char) => char.charCodeAt(0) < 32)) return null
  return /^[a-z][a-z0-9+.-]*:/i.test(url) && !/^https?:\/\//i.test(url) ? null : url
}
