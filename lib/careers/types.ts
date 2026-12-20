import type { Locale } from '@/i18n/config'

/** Words in English, and in the other languages where someone wrote them. */
export type RoleText = { en: string } & Partial<Record<Exclude<Locale, 'en'>, string>>

/**
 * The billing panel's staff role someone hired for a Careers role is invited
 * with for their trial, or none for a job done outside billing. Billing owns
 * these keys and never renames them (its tests pin them); this list only
 * grows when billing adds a role meant for a trial. After the trial the
 * owner may move them to a wider role in billing by hand.
 */
export const billingRoles = {
  none: 'No billing login',
  support_trial: 'support_trial: assigned tickets only',
  provisioning_trainee: 'provisioning_trainee: read-only services',
} as const
export type BillingRole = keyof typeof billingRoles
export const isBillingRole = (value: unknown): value is BillingRole => typeof value === 'string' && Object.hasOwn(billingRoles, value)

/**
 * Billing's Staff page with Invite staff open and the role picked (billing 1.0.58).
 * Only the role goes in this address, never a name or an email.
 */
export const billingStaffInvite = (role: Exclude<BillingRole, 'none'>) =>
  `https://billing.wslatl.com/admin/configuration/staff?invite=${encodeURIComponent(role)}`

export interface Role {
  /** Never changed or reused once applications point at it. */
  id: string
  open: boolean
  billingRole: BillingRole
  title: RoleText
  summary: RoleText
}

export const applicationStatuses = ['new', 'reviewing', 'accepted', 'declined'] as const
export type ApplicationStatus = (typeof applicationStatuses)[number]

/** What the applicant typed: kept sealed on disk. */
export interface Personal {
  name: string
  email: string
  timezone: string
  discord: string
  experience: string
  why: string
}

export interface Application {
  id: string
  roleId: string
  roleTitle: string
  status: ApplicationStatus
  createdAt: string
  decidedAt: string | null
  /** Null when the key is missing or does not open it. */
  personal: Personal | null
}

/** A role's words in a language, falling back to English. */
export function roleText(text: RoleText, locale: Locale): string {
  return (locale !== 'en' && text[locale]?.trim()) || text.en
}
