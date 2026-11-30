import { ArrowUpRight } from 'lucide-react'
import { Button } from '@/platform/components/button'
import { siteConfig } from '@/config/site'
import { words } from '@/i18n/words'
import { localizedReviews } from '@/i18n/content'

export function Reviews() {
  const t = words('header')
  const reviewsSection = localizedReviews()

  return (
    <section id="reviews" aria-labelledby="reviews-heading" className="border-t py-18 md:py-24">
      <div className="shell">
        <div className="card card-pad grid gap-7 md:p-10 lg:grid-cols-[minmax(0,1fr)_20rem] lg:items-center lg:gap-16">
          <div>
            <h2 id="reviews-heading" className="t-h2 text-foreground">
              {reviewsSection.title}
            </h2>
            <p className="mt-3 max-w-xl text-[1.0625rem] leading-relaxed text-muted-foreground">{reviewsSection.body}</p>
            <p className="mt-4 max-w-xl text-sm leading-relaxed text-subtle-foreground">
              {reviewsSection.ask}{' '}
              <a
                href={reviewsSection.learnMoreHref}
                target="_blank"
                rel="noopener noreferrer"
                className="text-link underline underline-offset-4 hover:text-foreground"
              >
                {reviewsSection.learnMore}
                <span className="sr-only">{t('newTab')}</span>
              </a>
            </p>
          </div>
          <div>
            <Button asChild size="lg" className="h-auto min-h-11 py-2.5 text-center whitespace-normal">
              <a href={siteConfig.links.trustpilot} target="_blank" rel="noopener noreferrer">
                {reviewsSection.cta}
                <ArrowUpRight aria-hidden="true" />
                <span className="sr-only">{t('newTab')}</span>
              </a>
            </Button>
          </div>
        </div>
      </div>
    </section>
  )
}
