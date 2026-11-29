import { ArrowUpRight } from 'lucide-react'
import { Button } from '@/platform/components/button'
import { siteConfig } from '@/config/site'
import { words } from '@/i18n/words'
import { localizedReviews } from '@/i18n/content'

export function Reviews() {
  const t = words('header')
  const reviewsSection = localizedReviews()

  return (
    <section id="reviews" aria-labelledby="reviews-heading" className="shell">
      <div className="grid grid-cols-1 gap-8 rounded-2xl border bg-card/30 p-6 sm:p-10 lg:grid-cols-[1fr_auto] lg:items-center lg:gap-16">
        <div className="max-w-2xl">
          <h2 id="reviews-heading" className="text-2xl font-semibold tracking-tight text-foreground md:text-3xl">
            {reviewsSection.title}
          </h2>
          <p className="mt-3 leading-relaxed text-muted-foreground">{reviewsSection.body}</p>
          <p className="mt-4 text-sm leading-relaxed text-muted-foreground">
            {reviewsSection.ask}{' '}
            <a
              href={reviewsSection.learnMoreHref}
              target="_blank"
              rel="noopener noreferrer"
              className="underline underline-offset-4 hover:text-foreground"
            >
              {reviewsSection.learnMore}<span className="sr-only">{t('newTab')}</span>
            </a>
          </p>
        </div>
        <Button asChild size="lg" className="h-auto min-h-11 justify-self-start py-2.5 text-center whitespace-normal">
          <a href={siteConfig.links.trustpilot} target="_blank" rel="noopener noreferrer">
            {reviewsSection.cta}
            <ArrowUpRight aria-hidden="true" />
            <span className="sr-only">{t('newTab')}</span>
          </a>
        </Button>
      </div>
    </section>
  )
}
