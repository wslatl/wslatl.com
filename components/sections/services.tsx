import { Check, Cpu, Gamepad2, Globe, Server, type LucideIcon } from 'lucide-react'
import { SectionHeader } from '@/components/ui/section-header'
import { WebBuildNote } from '@/components/pricing/web-build-note'
import { LinkArrow } from '@/platform/components/cards'
import { perUnit } from '@/platform/components/per-unit'
import { siteConfig } from '@/config/site'
import { webHosting } from '@/data/pricing'
import type { Service } from '@/data/services'
import { formatPrice, formatStorageMb, pricingHref, specRanges, startingPrice, webHostingHref, webHostingRanges } from '@/lib/pricing'
import { words } from '@/i18n/words'
import { getLocale } from '@/i18n/locale'
import { localePath } from '@/i18n/config'
import { localizedProductLine, localizedServices } from '@/i18n/content'

const icons: Record<string, LucideIcon> = {
  vps: Server,
  game: Gamepad2,
  dedicated: Cpu,
  web: Globe,
}

function specSummary(id: NonNullable<Service['pricing']>) {
  const { cpu, ramGb, storageGb } = specRanges(id)
  const line = localizedProductLine(id)
  return words()('home.services.specSummary', {
    plans: String(line.groups.reduce((n, g) => n + g.plans.length, 0)),
    cpuMin: String(cpu.min),
    cpuMax: String(cpu.max),
    cpuUnit: line.cpuUnit,
    ramMin: String(ramGb.min),
    ramMax: String(ramGb.max),
    storageMin: String(storageGb.min),
    storageMax: String(storageGb.max),
  })
}

/** Web hosting's line under its features, like specSummary for the product lines. */
function webSummary() {
  const { storageMb, emailAccounts } = webHostingRanges()
  return words()('home.services.webSummary', {
    plans: String(webHosting.plans.length),
    storageMin: formatStorageMb(storageMb.min),
    storageMax: formatStorageMb(storageMb.max),
    emailMin: String(emailAccounts.min),
    emailMax: String(emailAccounts.max),
  })
}

function ServiceCtas({ service }: { service: Service }) {
  const t = words('home.services')
  const locale = getLocale()
  const newTab = words()('header.newTab')
  const link = (href: string, label: string) => (
    <LinkArrow key={href} href={localePath(locale, href)} newTabLabel={newTab}>
      {label}
    </LinkArrow>
  )

  if (service.pricing === 'vps') return link(pricingHref('vps'), t('compareVps'))
  if (service.pricing === 'game') {
    return (
      <div className="flex flex-col items-start gap-2">
        {link(pricingHref('game'), t('compareGame'))}
        {link('/games', t('findGame'))}
      </div>
    )
  }
  if (service.id === 'web') return link(webHostingHref, t('compareWeb'))
  return link(siteConfig.paths.contact, t('getQuote'))
}

export function Services() {
  const t = words('home.services')
  const services = localizedServices()

  return (
    <section id="services" aria-labelledby="services-heading" className="border-t py-18 md:py-24">
      <div className="shell">
        <SectionHeader id="services-heading" title={t('heading')}>
          <p>{t('intro')}</p>
        </SectionHeader>

        <ul className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 min-[72rem]:grid-cols-4">
          {services.map((service) => {
            const Icon = icons[service.id] ?? Server
            const web = service.id === 'web'
            // Web hosting has a price list of its own (data/pricing.ts, webHosting), not a product line.
            const price = service.pricing ? startingPrice(service.pricing) : web ? webHostingRanges().price : null
            return (
              <li key={service.id} className="card card-pad flex flex-col">
                <Icon aria-hidden="true" className="size-6 text-icon" />
                <h3 className="t-h3 mt-4">{service.title}</h3>
                <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{service.description}</p>
                <ul className="mt-4 grid gap-2 text-sm">
                  {service.features.map((feature) => (
                    <li key={feature} className="flex items-start gap-2">
                      <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-link" />
                      {feature}
                    </li>
                  ))}
                </ul>
                {(service.pricing || web) && (
                  <p className="mt-4 text-[13px] leading-snug text-subtle-foreground">{service.pricing ? specSummary(service.pricing) : webSummary()}</p>
                )}
                <div className="mt-auto">
                  <div className="my-5 border-t" />
                  {price !== null ? (
                    <p className="flex min-h-[1.875rem] items-baseline gap-1 text-sm text-muted-foreground tabular-nums">
                      {t('from')} <b className="text-xl font-bold tracking-[-0.02em] text-foreground">{formatPrice(price)}</b>
                      {perUnit(t('perMonth'))}
                    </p>
                  ) : (
                    <p className="flex min-h-[1.875rem] items-baseline text-[15px] font-semibold">{t('quoted')}</p>
                  )}
                  <div className="mt-2.5">
                    <ServiceCtas service={service} />
                  </div>
                  {web && <WebBuildNote className="mt-3 text-[13px] leading-snug" />}
                </div>
              </li>
            )
          })}
        </ul>
      </div>
    </section>
  )
}
