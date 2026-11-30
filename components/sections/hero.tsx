import Link from 'next/link'
import { Check } from 'lucide-react'
import { Button } from '@/platform/components/button'
import { PlanPicker, type PickerProduct } from '@/platform/components/plan-picker'
import { siteConfig } from '@/config/site'
import type { PlanGroup } from '@/data/pricing'
import { formatGb, formatPrice } from '@/lib/pricing'
import { words } from '@/i18n/words'
import { getLocale } from '@/i18n/locale'
import { localePath } from '@/i18n/config'
import { localizedProductLines } from '@/i18n/content'

/** Budget first, as the design has it; the data lists Premium first. */
const tierOrder: PlanGroup['tier'][] = ['budget', 'premium']

/**
 * The picker's products, built from the published plans in data/pricing.ts
 * (through the page's language), so a price, a spec or the popular plan
 * changes here the moment it changes there.
 */
function pickerProducts(): PickerProduct[] {
  const t = words('home.hero')
  const labels = { vps: t('entries.vps'), game: t('entries.game') }
  return localizedProductLines().map((line) => ({
    id: line.id,
    label: labels[line.id],
    tiers: tierOrder.flatMap((tier) => {
      const group = line.groups.find((g) => g.tier === tier)
      if (!group) return []
      const storage = group.storageType === 'NVMe' ? 'NVMe' : 'SSD'
      return [
        {
          id: tier,
          label: t(`picker.${tier}.label`),
          detail: t(`picker.${tier}.detail`),
          plans: group.plans.map((plan) => ({
            id: plan.name,
            name: plan.name,
            spec: `${plan.cpu} ${line.cpuUnit}, ${formatGb(plan.ramGb)}, ${formatGb(plan.storageGb)} ${storage}`,
            price: formatPrice(plan.price),
            popular: plan.popular,
          })),
        },
      ]
    }),
  }))
}

export function Hero() {
  const t = words('home.hero')
  const locale = getLocale()
  const path = (href: string) => localePath(locale, href)

  return (
    <section
      aria-labelledby="hero-heading"
      className="shell grid gap-12 pt-14 pb-16 lg:grid-cols-[minmax(0,1fr)_26rem] lg:items-center lg:gap-16 lg:pt-22 lg:pb-24"
    >
      <div>
        <h1
          id="hero-heading"
          lang="en"
          className="text-[clamp(2.5rem,5.4vw,4.25rem)] leading-[1.02] font-bold tracking-[-0.035em] text-balance text-foreground"
        >
          {t('lineOne')} <span className="gradient-text serif-accent tracking-[-0.01em]">{t('emphasis')}</span> {t('lineTwo')}
        </h1>
        <p className="mt-5 max-w-[34rem] text-[clamp(1.0625rem,1.5vw,1.1875rem)] leading-relaxed text-pretty text-muted-foreground">
          {t('intro')}
        </p>
        <div className="mt-8 flex flex-wrap gap-3">
          <Button asChild size="lg">
            <a href={siteConfig.links.register} target="_blank" rel="noopener noreferrer">
              {words()('header.getStarted')}
              <span className="sr-only">{words()('header.newTab')}</span>
            </a>
          </Button>
          <Button asChild size="lg" variant="outline">
            <Link href={path('/pricing')}>{t('seePlans')}</Link>
          </Button>
        </div>
        <ul className="mt-8 flex flex-wrap gap-x-6 gap-y-2.5 text-[15px] text-muted-foreground">
          {(['sameDay', 'ddos', 'notice'] as const).map((fact) => (
            <li key={fact} className="flex items-center gap-2">
              <Check aria-hidden="true" className="size-4 shrink-0 text-link" />
              {t(`facts.${fact}`)}
            </li>
          ))}
        </ul>
      </div>

      {/* Continue is a link to /register, which sends the visitor on to the application on
          billing (config/links.json). A form could not go there: browsers hold its redirect to
          the policy's form-action, which stays 'self'. */}
      <PlanPicker
        products={pickerProducts()}
        continueHref={siteConfig.links.register}
        labels={{
          form: t('picker.form'),
          products: t('picker.products'),
          tiers: t('picker.tiers'),
          plans: t('picker.plans'),
          popular: words()('pricing.table.popular'),
          // The kit puts the chosen plan's name where {plan} is.
          continue: t('picker.continue', { plan: '{plan}' }),
        }}
        per={t('picker.per')}
        note={
          <>
            {t('picker.note')}{' '}
            <Link href={path('/#services')} className="text-link underline underline-offset-4 hover:text-foreground">
              {t('entries.other')}: {t('quoted')}
            </Link>
          </>
        }
      />
    </section>
  )
}
