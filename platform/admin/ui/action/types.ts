import type { IconName } from '../../icons'
import type { AdminRoute, Json, SecretRevealData } from '../form/types'

/**
 * What a server page hands a client island so it can act (the admin UI
 * spec, 4.0): plain values, never a function and never a Server Action, so
 * a row's actions, a menu's items and a bulk bar's buttons cross from the
 * server to the browser as data.
 */

/** The question before something that cannot be undone, naming the object: 'Delete monitor "API"?' */
export type ConfirmSpec = {
  /** A question that names the object. */
  title: string
  /** The consequence, and whether it can be undone. */
  body: string
  /** Repeats the action: "Delete monitor", never "Yes". */
  confirmLabel: string
  /** While it runs: "Deleting". */
  pendingLabel?: string
  /** The object's exact name, typed to confirm, for the highest-risk actions. */
  typeToConfirm?: string
  /** Who or what it affects, from the server: "The billing panel sends with it." */
  impact?: string[]
}

/** A link: another page, or an address off the admin in a new tab. */
export type LinkAction = {
  kind: 'link'
  label: string
  href: string
  icon?: IconName
  external?: boolean
  /** Why it cannot be used now: shown, never hidden. */
  disabledReason?: string
}

/** A JSON POST to one of the admin's routes, with what to ask first and what to do after. */
export type PostAction = {
  kind: 'post'
  label: string
  route: AdminRoute
  body?: Record<string, Json>
  icon?: IconName
  /** danger: drawn in the danger tone, last after a separator, through its confirm. */
  tone?: 'default' | 'danger'
  confirm?: ConfirmSpec
  /** Asks why before posting, for a change that affects someone else. */
  reason?: { label: string; required?: boolean }
  /** Asks for the password first, with what needs it. */
  stepUp?: { reasons: string[] }
  /** Shown, never hidden: "14 messages wait to go out from this address." */
  disabledReason?: string
  /** After it went through: a toast, a result beside the control, the page drawn again, or another admin page. */
  done?: { toast?: string; result?: string; refresh?: boolean; redirect?: string }
}

export type ActionDescriptor = LinkAction | PostAction

/** A line between groups of a Menu's items: destructive ones go last, after one. */
export type Separator = { kind: 'separator' }

/** One of a set, the current one checked: the languages. */
export type ChoiceItem = { kind: 'choice'; label: string; current: boolean; lang?: string; action: ActionDescriptor }

export type MenuItem = ActionDescriptor | Separator | ChoiceItem

/** What an admin route may answer to a post, besides its own data. */
export type ActionAnswer = {
  ok: true
  /** In the admin's language, as the route has it. */
  toast?: string
  /** Shown beside the control. */
  result?: string
  /** An address in the admin; the toast goes with it. */
  redirect?: string
  /** A secret shown once; never with redirect. */
  reveal?: SecretRevealData
}
