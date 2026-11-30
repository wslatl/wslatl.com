import Link from 'next/link'
import { Check } from 'lucide-react'
import { siteConfig } from '@/config/site'
import { words } from '@/i18n/words'
import { getLocale } from '@/i18n/locale'
import { localePath } from '@/i18n/config'
import { localizedCommitments, localizedFeatures, localizedLeadFeature } from '@/i18n/content'
import { sectionHeadingClass } from '@/components/ui/section-header'

const textLink = 'text-link underline underline-offset-4 hover:text-foreground'

export function WhyUs() {
  const t = words()
  const locale = getLocale()
  const commitments = localizedCommitments()
  const features = localizedFeatures()
  const leadFeature = localizedLeadFeature()

  return (
    <section id="why-us" aria-labelledby="why-us-heading" className="border-t py-18 md:py-24">
      <div className="shell">
        <div className="grid gap-8 lg:grid-cols-[24rem_minmax(0,1fr)] lg:items-start lg:gap-16">
          <div>
            <h2 id="why-us-heading" className={sectionHeadingClass}>
              {t('home.whyUs.heading')}
            </h2>
            <p className="mt-3 text-[1.0625rem] leading-relaxed text-pretty text-muted-foreground">{t('home.whyUs.intro')}</p>
          </div>
          <dl className="border-t">
            {commitments.map((item) => (
              <div key={item.value} className="grid gap-1 border-b py-[1.125rem] sm:grid-cols-[9rem_1fr] sm:items-baseline sm:gap-x-8">
                <dt className="text-xl font-bold tracking-[-0.02em] tabular-nums">{item.value}</dt>
                <dd className="text-muted-foreground">{item.label}</dd>
              </div>
            ))}
          </dl>
        </div>

        <ul className="mt-16 grid gap-8 md:grid-cols-3 md:gap-10">
          {features.map((feature) => {
            const Icon = feature.icon ?? Check
            return (
              <li key={feature.title}>
                <Icon aria-hidden="true" className="size-6 text-icon" />
                <h3 className="t-h3 mt-4">{feature.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{feature.description}</p>
              </li>
            )
          })}
        </ul>

        <div className="card card-pad mt-12 max-w-3xl">
          <h3 className="t-h3">{leadFeature.title}</h3>
          <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{leadFeature.description}</p>
          <p className="mt-4 flex flex-wrap gap-x-6 gap-y-2 text-sm font-medium">
            <a href={siteConfig.links.discord} target="_blank" rel="noopener noreferrer" className={textLink}>
              {t('home.whyUs.joinDiscord')}
              <span className="sr-only">{t('header.newTab')}</span>
            </a>
            <a href={siteConfig.links.billing} target="_blank" rel="noopener noreferrer" className={textLink}>
              {t('home.whyUs.openTicket')}
              <span className="sr-only">{t('header.newTab')}</span>
            </a>
          </p>
        </div>

        <p className="mt-8 text-[15px] text-muted-foreground">
          {t('home.whyUs.slaNotePrefix')}{' '}
          <Link href={localePath(locale, siteConfig.paths.sla)} className={textLink}>
            {t('home.whyUs.slaLink')}
          </Link>
          .
        </p>
      </div>
    </section>
  )
}
