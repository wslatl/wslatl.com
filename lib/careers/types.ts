import type { Locale } from '@/i18n/config'

/** Words in English, and in the other languages where someone wrote them. */
export type RoleText = { en: string } & Partial<Record<Exclude<Locale, 'en'>, string>>

export interface Role {
  id: string
  open: boolean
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
