import { PartnerCard } from '@/components/partners/partner-card'
import { SectionHeader } from '@/components/ui/section-header'
import { LinkArrow } from '@/platform/components/cards'
import { partners } from '@/data/partners'
import { localePath } from '@/i18n/config'
import { words } from '@/i18n/words'
import { getLocale } from '@/i18n/locale'
import { hasReferralCode, homePartners, partnersPageText } from '@/lib/partners'
import { cn } from '@/lib/utils'

/**
 * Partners on the home page: the featured ones and then the newest, as the
 * same cards /partners shows, so a partner is on the home page from the day
 * they are added (homePartners). Three fill the three columns of a wide
 * screen; between the phone and desktop layouts the grid has two, so the
 * third waits for /partners.
 */
export function Partners() {
  const locale = getLocale()
  const t = words('partners')
  const shown = homePartners(partners)
  if (shown.length === 0) return null
  const { intro } = partnersPageText(t, partners.length, locale, partners.filter(hasReferralCode).length)

  return (
    <section id="partners" aria-labelledby="partners-heading" className="border-t py-18 md:py-24">
      <div className="shell">
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-4">
          <SectionHeader id="partners-heading" title={t('heading')}>
            <p>{intro}</p>
          </SectionHeader>
          <LinkArrow href={localePath(locale, '/partners')} newTabLabel={words()('header.newTab')}>
            {t('seeAll', { count: String(partners.length) })}
          </LinkArrow>
        </div>
        <ul className="mt-10 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {shown.map((partner, index) => (
            <li key={partner.slug} className={cn(index === 2 && 'sm:max-lg:hidden')}>
              <PartnerCard partner={partner} headingLevel={3} />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
