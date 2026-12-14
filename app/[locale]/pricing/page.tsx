import Link from 'next/link'
import { Check, ChevronDown, Gamepad2, Server } from 'lucide-react'
import { SiteHeader } from '@/components/layout/site-header'
import { Footer } from '@/components/layout/footer'
import { PageHeader } from '@/components/layout/page-header'
import { PlanGroupTable } from '@/components/pricing/plan-group'
import { SectionNav } from '@/components/pricing/section-nav'
import { PricingJsonLd } from '@/components/seo/pricing-json-ld'
import { ShareLineAd } from '@/components/share/ads'
import { Button } from '@/platform/components/button'
import { sectionHeadingClass } from '@/components/ui/section-header'
import { siteConfig } from '@/config/site'
import { HowItWorks } from '@/components/sections/how-it-works'
import type { ProductLine } from '@/data/pricing'
import { uptimeTarget } from '@/data/sla'
import { formatPrice, specRanges, startingPrice, storageTypes } from '@/lib/pricing'
import { pageMetadata } from '@/lib/metadata'
import { pricingText } from '@/lib/page-text'
import { Main } from '@/platform/components/main'
import { perUnit } from '@/platform/components/per-unit'
import type { Metadata } from 'next'
import { languageTag, type Locale } from '@/i18n/config'
import { localePath } from '@/i18n/config'
import { getLocale, setLocale } from '@/i18n/locale'
import { words } from '@/i18n/words'
import { localizedProductLines } from '@/i18n/content'

interface PageProps {
  params: Promise<{ locale: Locale }>
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale } = await params
  setLocale(locale)
  return pageMetadata({ ...pricingText(locale), path: '/pricing', locale })
}

const lineIcons: Record<ProductLine['id'], typeof Server> = {
  vps: Server,
  game: Gamepad2,
}

function LineOverview({ line }: { line: ProductLine }) {
  const t = words('pricing')
  const Icon = lineIcons[line.id]
  const ranges = specRanges(line.id)
  return (
    <li className="card card-interactive card-pad">
      <p className="flex items-center gap-2.5 font-semibold">
        <Icon aria-hidden="true" className="size-5 text-icon" />
        {t(`lines.${line.id}`)}
      </p>
      <p className="mt-4 flex items-baseline gap-1 text-sm text-muted-foreground tabular-nums">
        {t('from')} <b className="text-[2rem] leading-none font-bold tracking-[-0.02em] text-foreground">{formatPrice(startingPrice(line.id))}</b>
        {perUnit(t('perMonth'))}
      </p>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground tabular-nums">
        {t('lineSummary', {
          plans: String(line.groups.reduce((n, g) => n + g.plans.length, 0)),
          ramMin: String(ranges.ramGb.min),
          ramMax: String(ranges.ramGb.max),
          cpuMin: String(ranges.cpu.min),
          cpuMax: String(ranges.cpu.max),
          cpuUnit: line.cpuUnit,
          // "NVMe or SATA SSD", in the page's own word for "or".
          storage: new Intl.ListFormat(languageTag(getLocale()), { type: 'disjunction' }).format(storageTypes(line.id)),
        })}
      </p>
      <a href={`#${line.anchor}`} className="card-link group mt-5 inline-flex items-center gap-1.5 text-sm font-semibold text-link underline-offset-[3px] hover:underline">
        {t('seePlans', { line: t(`lines.${line.id}`) })}
        <ChevronDown aria-hidden="true" className="size-3.5" />
      </a>
    </li>
  )
}

export default async function PricingPage({ params }: PageProps) {
  const { locale } = await params
  setLocale(locale)
  const t = words('pricing')
  const productLines = localizedProductLines()

  return (
    <>
      <SiteHeader />
      <PricingJsonLd lines={productLines} locale={locale} />
      <Main>
        <div className="shell">
          <PageHeader title={t('heading')} breadcrumbs={[]} crumbLabel={t('heading')} path="/pricing">
            <p>{t('intro')}</p>
            <p className="mt-3 text-base">
              {t('orderingPrefix')}{' '}
              <a href="#how-it-works" className="text-link underline underline-offset-4 hover:text-foreground">
                {t('orderingLink')}
              </a>
            </p>
          </PageHeader>

          <ul className="mb-14 grid gap-4 md:grid-cols-2">
            {productLines.map((line) => (
              <LineOverview key={line.id} line={line} />
            ))}
          </ul>

          <SectionNav
            label={t('planTypes')}
            items={productLines.map((line) => ({
              id: line.anchor,
              label: line.label,
              detail: `${t('from')} ${formatPrice(startingPrice(line.id))}`,
            }))}
          />

          {productLines.map((line) => (
            <section key={line.id} id={line.anchor} aria-labelledby={`${line.anchor}-heading`} className="scroll-mt-32 border-t pt-14 mt-14 first-of-type:mt-0 md:pt-20">
              <div className="mb-14 grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-start lg:gap-16">
                <div>
                  <h2 id={`${line.anchor}-heading`} className={sectionHeadingClass}>
                    {t(`lines.${line.id}`)}
                  </h2>
                  <p className="mt-3.5 max-w-2xl text-[1.0625rem] leading-relaxed text-muted-foreground">{line.intro}</p>
                  <ShareLineAd line={line} className="mt-5" />
                </div>
                <div className="card px-6 pt-5 pb-6">
                  <h3 className="text-[15px] font-semibold">{t('included')}</h3>
                  <ul className="mt-3.5 grid gap-2 text-sm text-muted-foreground">
                    {[...line.included, t('uptimeIncluded', { target: uptimeTarget(line.id) })].map((item) => (
                      <li key={item} className="flex items-start gap-2">
                        <Check aria-hidden="true" className="mt-[3px] size-4 shrink-0 text-link" />
                        <span>{item}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <div className="space-y-14">
                {line.groups.map((group) => (
                  <PlanGroupTable key={group.id} line={line} group={group} />
                ))}
              </div>
            </section>
          ))}

          <section aria-labelledby="custom-heading" className="card card-pad mt-20 grid grid-cols-1 gap-6 md:grid-cols-[1fr_auto] md:items-center md:p-8">
            <div>
              <h2 id="custom-heading" className="t-h3 text-foreground">
                {t('custom.heading')}
              </h2>
              <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">{t('custom.body')}</p>
            </div>
            <Button asChild variant="outline" size="lg">
              <Link href={localePath(locale, siteConfig.paths.contact)}>{t('custom.cta')}</Link>
            </Button>
          </section>

          <div className="mt-20 border-t pt-16">
            <HowItWorks compact />
          </div>
        </div>
      </Main>
      <Footer />
    </>
  )
}
