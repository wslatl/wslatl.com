import { PricingTable } from '@/platform/components/pricing-table'
import { ComparisonList } from '@/components/pricing/comparisons'
import type { PlanGroup, ProductLine } from '@/data/pricing'
import { siteConfig } from '@/config/site'
import { formatGb, formatPrice, formatTraffic } from '@/lib/pricing'
import { words } from '@/i18n/words'

interface PlanGroupTableProps {
  line: ProductLine
  group: PlanGroup
  /** Game pages turn this off and place their own comparisons (data/pricing.ts). */
  showComparisons?: boolean
}

/**
 * One plan group (e.g. "Budget VPS"): its title, what it runs on, the price
 * comparisons that apply, and the kit's plan table. Order leaves for the
 * billing portal through the site's own /register, in a new tab.
 */
export function PlanGroupTable({ line, group, showComparisons = true }: PlanGroupTableProps) {
  const t = words('pricing')
  const showTraffic = group.plans.some((p) => p.trafficTb !== undefined)
  const headingId = `${group.id}-heading`
  // An absolute address, so the table's Order links open in a new tab like every other way out.
  const order = `${siteConfig.siteUrl}${siteConfig.links.register}`

  return (
    <section id={group.id} aria-labelledby={headingId} className="scroll-mt-32">
      <h3 id={headingId} className="flex flex-wrap items-baseline gap-x-3 gap-y-1 text-[1.375rem] font-bold tracking-[-0.02em] text-foreground">
        {group.label}
        <span className="text-sm font-medium tracking-normal text-muted-foreground">
          {group.storageType} {t('storageSuffix')}
        </span>
      </h3>
      <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-muted-foreground">{group.description}</p>
      {showComparisons && group.comparisons && <ComparisonList ids={group.comparisons} className="mt-5" />}
      <PricingTable
        // The kit sizes the scroll box for four columns; with traffic and a Popular badge the table needs more (44rem holds the widest).
        className="mt-6 [&>div]:min-w-[44rem]"
        caption={t('table.caption', { group: group.label })}
        columns={[line.cpuUnit, t('table.ram'), t('table.storage'), ...(showTraffic ? [t('table.traffic')] : [])]}
        labels={{ plan: t('table.plan'), price: t('table.price'), per: t('perMonth'), order: t('table.order'), popular: t('table.popular') }}
        newTabLabel={words()('header.newTab')}
        rows={group.plans.map((plan) => ({
          name: plan.name,
          specs: [
            String(plan.cpu),
            formatGb(plan.ramGb),
            formatGb(plan.storageGb),
            ...(showTraffic ? [formatTraffic(plan) ?? t('table.notAvailable')] : []),
          ],
          price: formatPrice(plan.price),
          popular: plan.popular,
          href: order,
        }))}
      />
    </section>
  )
}
