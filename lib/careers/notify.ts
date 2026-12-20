import 'server-only'
import nodemailer from 'nodemailer'
import { createEmail, defineEmailBrand } from '@/platform/email'
import { siteConfig } from '@/config/site'
import type { Application } from './types'

/**
 * One email to the owner per new application, through the WSLATL mail
 * gateway (the notification server). It holds the role, the applicant's
 * name and a link to the application in /admin, nothing more: the rest stays
 * in the admin. Every string goes through the kit's template, which escapes it.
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

/** Sends the email. Never throws: a failure is logged, and the application is kept either way. */
export async function notifyOwner(application: Application): Promise<void> {
  const settings = mailSettings()
  if (!settings || !application.personal) return
  try {
    const { subject, html, text } = applicationEmail(application, application.personal.name)
    const transport = nodemailer.createTransport({
      host: settings.host,
      port: settings.port,
      secure: settings.port === 465,
      requireTLS: settings.port !== 465,
      auth: { user: settings.user, pass: settings.password },
      connectionTimeout: 15_000,
      socketTimeout: 30_000,
    })
    await transport.sendMail({
      from: settings.from,
      to: settings.to,
      subject,
      html,
      text,
      // Staff mail to the owner: the gateway's unsubscribe footer has no place here.
      headers: { 'X-WSLATL-No-Unsubscribe': '1' },
    })
  } catch (error) {
    // The message only: an SMTP error can quote the server's words, never the password.
    console.error(`[careers] The email about a new application was not sent: ${error instanceof Error ? error.message : String(error)}`)
  }
}
