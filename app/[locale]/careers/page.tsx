import type { Metadata } from 'next'
import { connection } from 'next/server'
import Link from 'next/link'
import { SiteHeader } from '@/components/layout/site-header'
import { Footer } from '@/components/layout/footer'
import { PageHeader } from '@/components/layout/page-header'
import { ApplyForm, type ApplyWords } from '@/components/careers/apply-form'
import { siteConfig } from '@/config/site'
import { Main } from '@/platform/components/main'
import { localePath, type Locale } from '@/i18n/config'
import { words } from '@/i18n/words'
import { setLocale } from '@/i18n/locale'
import { pageMetadata } from '@/lib/metadata'
import { careersText } from '@/lib/page-text'
import { careersKey, formToken } from '@/lib/careers/key'
import { openRoles } from '@/lib/careers/store'
import { roleText } from '@/lib/careers/types'
import { limits, timezones } from '@/lib/careers/validate'

interface PageProps {
  params: Promise<{ locale: Locale }>
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

const problems = ['busy', 'closed', 'refused', 'expired', 'invalid'] as const

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params
  setLocale(locale)
  return pageMetadata({ ...careersText(locale), path: '/careers', locale })
}

export default async function CareersPage({ params, searchParams }: PageProps) {
  // The roles are edited in the admin, and the form carries the time it was drawn.
  await connection()
  const { locale } = await params
  setLocale(locale)
  const t = words('careers')
  const query = await searchParams
  const key = careersKey()
  const roles = await openRoles()
  const error = typeof query.error === 'string' ? problems.find((value) => value === query.error) ?? null : null
  const initial = query.sent === '1' ? 'sent' : error

  const applyWords: ApplyWords = {
    role: t('form.role'),
    rolePlaceholder: t('form.rolePlaceholder'),
    name: t('form.name'),
    email: t('form.email'),
    timezone: t('form.timezone'),
    timezonePlaceholder: t('form.timezonePlaceholder'),
    timezoneHint: t('form.timezoneHint'),
    discord: t('form.discord'),
    discordHint: t('form.discordHint'),
    experience: t('form.experience'),
    experienceHint: t('form.experienceHint'),
    why: t('form.why'),
    whyHint: t('form.whyHint'),
    submit: t('form.submit'),
    sending: t('form.sending'),
    sentTitle: t('sent.title'),
    sentBody: t('sent.body'),
    needsScript: t('form.needsScript'),
    errors: {
      required: t('errors.required'),
      tooLong: t.raw('errors.tooLong') as string,
      email: t('errors.email'),
      choice: t('errors.choice'),
      summary: t('errors.summary'),
      busy: t('errors.busy'),
      closed: t('errors.closed'),
      refused: t('errors.refused'),
      expired: t('errors.expired'),
      network: t('errors.network'),
      checkAgain: t('errors.checkAgain'),
    },
  }

  return (
    <>
      <SiteHeader />
      <Main className="shell">
        <PageHeader title={t('heading')} breadcrumbs={[]} crumbLabel={t('crumb')} path="/careers">
          <p>{t('intro')}</p>
          <p>{t('trial')}</p>
        </PageHeader>

        <section aria-labelledby="roles-heading" className="mt-12">
          <h2 id="roles-heading" className="text-2xl font-semibold tracking-tight text-foreground">
            {t('rolesHeading')}
          </h2>
          {roles.length > 0 ? (
            <ul className="mt-6 grid gap-4 md:grid-cols-3">
              {roles.map((role) => (
                <li key={role.id} className="rounded-lg border bg-card p-6">
                  <h3 className="text-lg font-semibold text-foreground">{roleText(role.title, locale)}</h3>
                  <p className="mt-2 text-muted-foreground">{roleText(role.summary, locale)}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-4 text-muted-foreground">{t('noRoles')}</p>
          )}
        </section>

        {roles.length > 0 && !key && (
          <p id="apply" className="mt-10 rounded-md border bg-card p-4 text-muted-foreground">
            {t('errors.closed')}
          </p>
        )}
        {roles.length > 0 && key && (
          <section id="apply" aria-labelledby="apply-heading" className="mt-14 max-w-3xl scroll-mt-28">
            <h2 id="apply-heading" className="text-2xl font-semibold tracking-tight text-foreground">
              {t('form.heading')}
            </h2>
            <p className="mt-2 text-muted-foreground">
              {t('form.intro')}{' '}
              <Link href={localePath(locale, siteConfig.paths.privacy)} className="font-medium text-link underline underline-offset-[3px]">
                {t('form.privacyLink')}
              </Link>
            </p>
            <div className="mt-6">
              <ApplyForm
                locale={locale}
                token={formToken(key)}
                roles={roles.map((role) => ({ id: role.id, title: roleText(role.title, locale) }))}
                timezones={timezones}
                limits={limits}
                words={applyWords}
                initial={initial}
              />
            </div>
          </section>
        )}
      </Main>
      <Footer />
    </>
  )
}
