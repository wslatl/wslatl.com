/**
 * The shapes the admin's forms share with the server (the admin UI spec,
 * 4.0, 4.11, 4.12 and 4.19): what a page hands a form's islands, and what
 * a route answers them. Plain values only, so each can cross from a server
 * page to a client island.
 */

/** An address under the admin's own routes. Every island that acts posts here, and nowhere else. */
export type AdminRoute = `/admin/api/${string}`

/** A value a form sends and a route answers with: JSON, and nothing else. */
export type Json = string | number | boolean | null | Json[] | { [key: string]: Json }

/**
 * Who did something, as history, source lines and SecretField name them.
 * An app with accounts names the account; the shared password knows no
 * person, so it names the address it was used from.
 */
export type Actor = { kind: 'account'; label: string } | { kind: 'shared'; ip: string }

/** When a change to a setting takes effect. */
export type Applies = 'now' | 'next-update' | 'next-build' | 'restart'

/** How the app's server restarts, which words the restart sentence (platform.config.mjs, admin.settings.restartHow). */
export type RestartHow = 'panel' | 'compose'

/**
 * Where the value a setting uses now comes from (the admin UI spec, 5.1).
 * Which kinds an app shows depends on how it runs: a panel app never shows
 * Compose or a secret file, and the notification site never shows the panel.
 */
export type FieldSource =
  | { kind: 'default' }
  /** .env in the app's folder. */
  | { kind: 'env'; name: string }
  /** The hosting panel's startup variables. */
  | { kind: 'panel'; name: string }
  /** docker-compose.yml's own environment for a service, not .env. */
  | { kind: 'compose'; name: string; service: string }
  /** A root-only file handed in as a Docker secret. */
  | { kind: 'secret-file'; path: string }
  /** Saved in the admin: when (ISO), by whom, and the name in the environment it takes the place of, if any. */
  | { kind: 'stored'; at: string; by: Actor; overrides?: 'env' | 'panel' | 'compose'; name?: string }
  /** A member of a unit, whose fieldset says where all of it comes from at once. */
  | { kind: 'unit'; unit: string }

/**
 * What a page knows about a secret, and all it may know: never the value,
 * not even masked, and never its length (the admin UI spec, 4.19 and 5.6).
 */
export type SecretState =
  | { set: false }
  | { set: true; source: 'stored'; changedAt?: string; changedBy?: Actor }
  | { set: true; source: 'env' | 'panel'; envName: string }
  /** Cleared in the admin: the mark stops the .env value applying too, until a new one is saved. */
  | { set: false; cleared: { at: string; by: Actor; envStillSet: boolean }; envName: string }
  /** Secrets cannot be read now, and why, in words for where this app's key comes from. */
  | { off: string }

/** A secret a route made, shown once (the admin UI spec, 4.21): host, port and user beside the password. */
export type SecretRevealData = {
  /** "Copy the new SMTP password". */
  title: string
  /** Each value to copy. secret marks the ones that must never be shown again; all are shown here in full. */
  items: { label: string; value: string; mono?: boolean; secret?: boolean }[]
  /** Where it goes, and how to use it. */
  note?: string
}

/** One choice in a Combobox (the admin UI spec, 4.42). */
export type ComboOption = {
  value: string
  label: string
  /** The id of its group, from the Combobox's groups. */
  group?: string
  /** A second line, in Secondary. */
  description?: string
  /** Other words that find it: "cs2" for "Counter-Strike 2". */
  keywords?: string[]
  /** The label's language, when it is not the page's. */
  lang?: string
  disabled?: boolean
  /** Why it cannot be chosen, shown with it. */
  disabledReason?: string
}

/** What a test route answers (the admin UI spec, 4.25): what it reached and learnt, never what it used. */
export type TestAnswer =
  | { ok: true; result: string; detail?: string }
  | { ok?: false; error: string; detail?: string; detailLang?: string }

/**
 * What a form's route may answer, by status (the admin UI spec, 4.11):
 * - 200 `{ ok: true, values?, message?, appliesLater?, notice?, version? }`
 * - 202 `{ verify: { sentTo, expiresAt, route } }`: a code went out through the new login
 * - 428 `{ stepUp: { reasons, kind?, wrong? } }`: the password, asked (again)
 * - 422 `{ errors, together?, message? }`
 * - 409 `{ conflict: true }`, 401, and any other status with `{ error }`
 */
export type FormAnswer = {
  ok?: boolean
  /** The values as the server keeps them, which become the form's own. */
  values?: Record<string, Json>
  /** In place of "Saved". */
  message?: string
  /** What is not live yet: "The new step limit applies at the next update." */
  appliesLater?: string
  /** Where the notice about this change went: "owner@wslatl.com". */
  notice?: string
  /** The record's new version, sent back with the next save. */
  version?: string
  errors?: Record<string, string>
  together?: { fields: string[]; message: string }[]
  conflict?: boolean
  stepUp?: { reasons?: string[]; kind?: 'password' | 'password-and-code'; wrong?: boolean }
  verify?: { sentTo?: string; expiresAt?: string; route?: AdminRoute; wrong?: boolean; expired?: boolean }
  error?: string
}
