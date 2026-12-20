import 'server-only'
import type { StatusSet } from '@/platform/admin/ui/badge'
import { careersKeyProblem, keyInDotEnv } from '@/lib/careers/key'
import { mailSettings } from '@/lib/careers/notify'
import { dataDir, serverFolder } from '@/lib/careers/store'
import { applicationStatuses, type ApplicationStatus } from '@/lib/careers/types'

/** The admin's words for each status, with its tone and icon. English only, like the rest of this admin's own pages. */
export const statusSet: StatusSet = {
  new: { label: 'New', tone: 'info', icon: 'inbox' },
  reviewing: { label: 'Reviewing', tone: 'warning', icon: 'eye' },
  accepted: { label: 'Accepted', tone: 'success', icon: 'circle-check' },
  declined: { label: 'Declined', tone: 'neutral', icon: 'circle-x' },
}

export const isStatus = (value: unknown): value is ApplicationStatus =>
  typeof value === 'string' && (applicationStatuses as readonly string[]).includes(value)

/** Ids are UUIDs or the seed roles' slugs: nothing else reaches the store. */
export const isId = (value: unknown): value is string => typeof value === 'string' && /^[a-z0-9-]{1,64}$/.test(value)

/** What the admin should say is not set up, each a sentence naming the setting, never a value. */
export async function careersProblems(): Promise<string[]> {
  const problems: string[] = []
  if (await keyInDotEnv(serverFolder())) {
    problems.push('CAREERS_KEY is written in .env, which the host\'s backups hold beside the applications it opens. Move it to the panel\'s startup variables and delete the line from .env.')
  }
  const key = careersKeyProblem()
  if (key) problems.push(key)
  try {
    dataDir()
  } catch (error) {
    problems.push(error instanceof Error ? error.message : String(error))
  }
  if (!mailSettings()) {
    problems.push('No email goes out about new applications: set SMTP_USER, SMTP_PASSWORD, CAREERS_MAIL_FROM and CAREERS_NOTIFY_TO in .env. Applications are still kept here.')
  }
  return problems
}
