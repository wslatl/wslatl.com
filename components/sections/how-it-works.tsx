import { siteConfig } from '@/config/site'
import { SectionHeader } from '@/components/ui/section-header'
import { cn } from '@/lib/utils'
import { listOf, words } from '@/i18n/words'

interface HowItWorksProps {
  /** Tighter version for the pricing page, without the section intro. */
  compact?: boolean
}

export function HowItWorks({ compact = false }: HowItWorksProps) {
  const t = words('home.howItWorks')
  const steps = listOf<{ title: string; description: string }>('home.howItWorks.steps')
  return (
    <section
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className={cn(!compact && 'border-t py-18 md:py-24')}
    >
      <div className={cn(!compact && 'shell')}>
        <SectionHeader id="how-it-works-heading" title={t('heading')}>
          {!compact && <p>{t('intro')}</p>}
        </SectionHeader>

        <ol className="mt-10 grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-10">
          {steps.map((step, idx) => (
            <li key={step.title} className="border-t pt-6">
              <span
                aria-hidden="true"
                className="grid size-8 place-items-center rounded-full border border-icon/55 font-mono text-sm font-semibold text-icon tabular-nums"
              >
                {idx + 1}
              </span>
              <h3 className="t-h3 mt-4">
                <span className="sr-only">{t('step', { n: String(idx + 1) })}</span>
                {step.title}
              </h3>
              <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">{step.description}</p>
            </li>
          ))}
        </ol>

        <p className="mt-8 text-[15px] text-muted-foreground">
          {t('readyPrefix')}{' '}
          <a
            href={siteConfig.links.register}
            target="_blank"
            rel="noopener noreferrer"
            className="text-link underline underline-offset-4 hover:text-foreground"
          >
            {t('requestAccess')}
            <span className="sr-only">{words()('header.newTab')}</span>
          </a>{' '}
          {t('or')}{' '}
          <a
            href={siteConfig.links.discord}
            target="_blank"
            rel="noopener noreferrer"
            className="text-link underline underline-offset-4 hover:text-foreground"
          >
            {t('askOnDiscord')}
            <span className="sr-only">{words()('header.newTab')}</span>
          </a>{' '}
          {t('readySuffix')}
        </p>
      </div>
    </section>
  )
}
