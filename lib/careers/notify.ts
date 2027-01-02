import 'server-only'
import nodemailer from 'nodemailer'
import { SHARED_SOCIAL, createEmail, defineEmailBrand } from '@/platform/email'
import { siteConfig } from '@/config/site'
import { localePath, type Locale } from '@/i18n/config'
import { wordsFor } from '@/i18n/words'
import type { Application } from './types'

/**
 * Two emails per new application, through the WSLATL mail gateway (the
 * notification server). The owner's holds the role, the applicant's name and
 * a link to the application in /admin, nothing more: the rest stays in the
 * admin. The applicant's confirms it arrived, in their language, and holds
 * nothing they typed. Every string goes through the kit's template, which
 * escapes it.
 *
 * Settings in .env: SMTP_USER and SMTP_PASSWORD (a mail login made for
 * wslatl.com in the notification server's admin), CAREERS_MAIL_FROM (an
 * address that login may send from) and CAREERS_NOTIFY_TO. SMTP_HOST and
 * SMTP_PORT default to smtp.wslatl.com and 587.
 */

const brand = defineEmailBrand({
  name: 'WSLATL',
  legalName: 'WSLATL LLC',
  url: siteConfig.siteUrl,
  legal: {
    terms: `${siteConfig.siteUrl}/legal/terms`,
    privacy: `${siteConfig.siteUrl}/legal/privacy`,
    refunds: `${siteConfig.siteUrl}/legal/refund`,
  },
  social: SHARED_SOCIAL,
})

export interface MailSettings {
  host: string
  port: number
  user: string
  password: string
  from: string
  to: string
}

/** The mail settings, or null with no email sent while any is missing. */
export function mailSettings(env: NodeJS.ProcessEnv = process.env): MailSettings | null {
  const user = env.SMTP_USER?.trim()
  const password = env.SMTP_PASSWORD ?? ''
  const from = env.CAREERS_MAIL_FROM?.trim()
  const to = env.CAREERS_NOTIFY_TO?.trim()
  if (!user || !password || !from || !to) return null
  const port = Number(env.SMTP_PORT || 587)
  return { host: env.SMTP_HOST?.trim() || 'smtp.wslatl.com', port: Number.isInteger(port) ? port : 587, user, password, from, to }
}

/** The email itself: subject, html and text. Exported for the tests. */
export function applicationEmail(application: Pick<Application, 'id' | 'roleTitle'>, name: string) {
  const mail = createEmail(brand, { locale: 'en' })
  const link = `${siteConfig.siteUrl}/admin/careers/${application.id}`
  return mail.render({
    subject: `New application: ${application.roleTitle}`,
    preheader: `${name} applied for ${application.roleTitle}.`,
    label: 'Careers',
    audience: 'staff',
    reason: 'You get this because you receive careers applications for wslatl.com.',
    body: [
      mail.heading('New application'),
      mail.summary([
        { label: 'Role', value: application.roleTitle },
        { label: 'Name', value: name },
      ]),
      mail.button('Read it in the admin', link),
      mail.text('The rest of the application stays in the admin.', { small: true, muted: true }),
    ],
  })
}

/** The confirmation to the applicant, in the language they applied in: subject, html and text. Exported for the tests. */
export function confirmationEmail(roleTitle: string, locale: Locale) {
  const t = wordsFor(locale, 'careers.email')
  const mail = createEmail(brand, { locale })
  return mail.render({
    subject: t('subject', { role: roleTitle }),
    preheader: t('preheader'),
    label: t('label'),
    audience: 'guest',
    reason: t('reason'),
    // Nothing the applicant typed: an address someone else entered gets the
    // role's name, set by the owner, and nothing a stranger wrote.
    body: [
      mail.heading(t('heading')),
      mail.paragraphs([t('received', { role: roleTitle }), t('next'), t('notYou')]),
      mail.text([t('privacyLead'), ' ', mail.link(t('privacyLink'), `${siteConfig.siteUrl}${localePath(locale, siteConfig.paths.privacy)}`)], { small: true, muted: true }),
    ],
  })
}

type Built = { subject: string; html: string; text: string }

/** Builds and sends one email. Never throws: building it is inside too, so a bad message only logs. */
async function send(settings: MailSettings, to: string | { name: string; address: string }, build: () => Built, what: string): Promise<void> {
  try {
    const message = { to, ...build() }
    const transport = nodemailer.createTransport({
      host: settings.host,
      port: settings.port,
      // The gateway's implicit-TLS port is 465, or 1465 where it is published there.
      secure: settings.port === 465 || settings.port === 1465,
      requireTLS: settings.port !== 465 && settings.port !== 1465,
      auth: { user: settings.user, pass: settings.password },
      connectionTimeout: 15_000,
      socketTimeout: 30_000,
    })
    await transport.sendMail({
      from: settings.from,
      ...message,
      // One email about one application: the gateway's unsubscribe footer has no place here.
      headers: { 'X-WSLATL-No-Unsubscribe': '1' },
    })
  } catch (error) {
    // The message only: an SMTP error can quote the server's words, never the password.
    console.error(`[careers] The email ${what} was not sent: ${error instanceof Error ? error.message : String(error)}`)
  }
}

/** Tells the owner, and the applicant unless `confirm` is false. Never throws: a failure is logged, and the application is kept either way. */
export async function sendApplicationEmails(application: Application, roleTitle: string, locale: Locale, confirm: boolean): Promise<void> {
  const settings = mailSettings()
  if (!settings || !application.personal) return
  const { name, email } = application.personal
  await send(settings, settings.to, () => applicationEmail(application, name), 'about a new application')
  // An address object, so nodemailer takes it as one recipient whatever it holds.
  if (confirm) await send(settings, { name: '', address: email }, () => confirmationEmail(roleTitle, locale), 'to the applicant')
}
