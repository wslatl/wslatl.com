import { ChevronDown } from 'lucide-react'
import { JsonLd } from '@/components/seo/json-ld'
import { siteConfig } from '@/config/site'
import { SectionHeader } from '@/components/ui/section-header'
import type { Faq } from '@/data/faqs'
import { cn } from '@/lib/utils'
import { words } from '@/i18n/words'

/**
 * Native <details> disclosures: keyboard and screen reader support for free,
 * no client JavaScript, and find-in-page can open a closed answer.
 *
 * The same questions and answers go out as FAQPage data, word for word, since
 * search engines only accept structured data that matches what the page shows.
 */
export function FaqList({ faqs, className }: { faqs: Faq[]; className?: string }) {
  return (
    <>
    <JsonLd
      data={{
        '@context': 'https://schema.org',
        '@type': 'FAQPage',
        mainEntity: faqs.map((faq) => ({
          '@type': 'Question',
          name: faq.question,
          acceptedAnswer: { '@type': 'Answer', text: faq.answer },
        })),
      }}
    />
    <div className={cn('divide-y border-y', className)}>
      {faqs.map((faq) => (
        <details key={faq.question} className="faq-item group">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-6 rounded-md py-[1.125rem] font-semibold text-foreground marker:hidden [&::-webkit-details-marker]:hidden">
            {faq.question}
            <ChevronDown
              aria-hidden="true"
              className="mt-0.5 size-[1.125rem] shrink-0 text-muted-foreground transition-transform duration-200 group-open:rotate-180"
            />
          </summary>
          <p className="max-w-3xl pb-5 leading-[1.7] text-muted-foreground">{faq.answer}</p>
        </details>
      ))}
    </div>
    </>
  )
}

export function FAQ({ faqs }: { faqs: Faq[] }) {
  const t = words()

  return (
    <section id="faq" aria-labelledby="faq-heading" className="border-t py-18 md:py-24">
      <div className="shell grid grid-cols-1 gap-10 lg:grid-cols-[24rem_minmax(0,1fr)] lg:gap-16">
        <SectionHeader id="faq-heading" title={t('home.faq.heading')}>
          <p>
            {t('home.faq.stillNotSure')}{' '}
            <a
              href={siteConfig.links.discord}
              target="_blank"
              rel="noopener noreferrer"
              className="text-link underline underline-offset-4 hover:text-foreground"
            >
              {t('home.faq.askOnDiscord')}
              <span className="sr-only">{t('header.newTab')}</span>
            </a>
            {t('home.faq.alwaysAround')}
          </p>
        </SectionHeader>
        <FaqList faqs={faqs} />
      </div>
    </section>
  )
}
