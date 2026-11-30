import { contentText } from '../server/page-language'
import { AlertBox } from './alert-box'
import { Dismissible } from './dismissible'
import type { AlertTone } from './tone'

export type InlineAlertProps = {
  tone: AlertTone
  /** What happened, in a few words: "Updates are off". Drawn in the tone's colour. */
  title?: string
  /** What it means and what to do, with inline links and code chips. */
  children?: React.ReactNode
  /** Small buttons or links, 12px under the text. */
  actions?: React.ReactNode
  /** inline: a box inside a page or card. banner: page-level and full width, for a problem the whole page or app has. */
  variant?: 'inline' | 'banner'
  /** A spinner in place of the icon, for a state that is waiting on something. */
  busy?: boolean
  /** The owner may put it away. Only when nothing is wrong: info and success. */
  dismissible?: boolean
  /**
   * off (the default): drawn with the page, and not announced, which would
   * only be noise. An alert that appears after an action is polite (info,
   * success) or assertive (warning, danger).
   */
  live?: 'off' | 'polite' | 'assertive'
  className?: string
}

/**
 * A message in a box (the admin UI spec, 4.27): one text style for each
 * part, so a box never mixes three. The icon and the title take the tone's
 * colour, the text stays in the page's own; the fill is the tone at 8%.
 * Screen readers hear the tone as a word before the title ("Warning:"),
 * since the icon is hidden from them. Rendered on the server; only Dismiss
 * is a client island. A form's islands draw the same box (alert-box.tsx).
 */
export function InlineAlert({ tone, title, children, actions, variant = 'inline', busy = false, dismissible = false, live = 'off', className }: InlineAlertProps) {
  const { t } = contentText()
  const canDismiss = dismissible && (tone === 'info' || tone === 'success')
  const alert = (
    <AlertBox tone={tone} title={title} actions={actions} variant={variant} busy={busy} live={live} prefix={t(`ui.tone.${tone}`)} dismissRoom={canDismiss} className={className}>
      {children}
    </AlertBox>
  )
  return canDismiss ? <Dismissible label={t('ui.dismiss')}>{alert}</Dismissible> : alert
}

/** A page-level InlineAlert, full width, for a problem the whole page or app has: the system notice is one. */
export function Banner(props: Omit<InlineAlertProps, 'variant'>) {
  return <InlineAlert {...props} variant="banner" />
}
