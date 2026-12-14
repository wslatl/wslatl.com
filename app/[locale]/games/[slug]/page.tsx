import type { Metadata } from 'next'
import Link from 'next/link'
import { notFound } from 'next/navigation'
import { Check } from 'lucide-react'
import { SiteHeader } from '@/components/layout/site-header'
import { Footer } from '@/components/layout/footer'
import { PageHeader } from '@/components/layout/page-header'
import { PlanGroupTable } from '@/components/pricing/plan-group'
import { ComparisonList, comparisonLine } from '@/components/pricing/comparisons'
import { FaqList } from '@/components/sections/faq'
import { ShareGameAd } from '@/components/share/ads'
import { Button } from '@/platform/components/button'
import { games, ramNeedGb, type RamRow } from '@/data/games'
import { gameComparisons } from '@/data/pricing'
import { siteConfig } from '@/config/site'
import { formatPrice, gameEntryPlan, smallestPlansWithRam } from '@/lib/pricing'
import { pageMetadata } from '@/lib/metadata'
import { gameText } from '@/lib/page-text'
import { slugify } from '@/lib/utils'
import { gameGuidesUrl } from '@/lib/knowledge-base'
import { SiteLink } from '@/platform/components/site-link'
import { Main } from '@/platform/components/main'
import { perUnit } from '@/platform/components/per-unit'
import { localePath, type Locale } from '@/i18n/config'
import { getLocale, setLocale } from '@/i18n/locale'
import { categoryInSentence, words } from '@/i18n/words'
import { localizedGames, localizedProductLine } from '@/i18n/content'

interface PageProps {
  params: Promise<{ locale: Locale; slug: string }>
}

/** The game in the language of the page, or nothing when the slug is unknown. */
function localizedGame(slug: string, locale: Locale) {
  return localizedGames(locale).find((game) => game.slug === slug)
}

/**
 * "P-GAME-8 ($17.50/mo) or B-GAME-8 ($15.91/mo)", one plan per plan group,
 * or a way to ask when nothing is big enough. Rows sized "per map" (clusters)
 * name the plan for each map, since every map in a cluster runs as its own
 * server.
 */
function PlansThatFit({ row }: { row: RamRow }) {
  const t = words('games.detail')
  const perMonth = words('pricing')('perMonth')
  const fits = smallestPlansWithRam('game', ramNeedGb(row))
  if (fits.length === 0) {
    return (
      <Link
        href={localePath(getLocale(), siteConfig.paths.contact)}
        className="text-link underline underline-offset-4 hover:text-foreground"
      >
        {t('tooBig')}
      </Link>
    )
  }
  return fits.map(({ plan }, i) => (
    <span key={plan.name}>
      {i === 0 && row.perMap && t('perMap')}
      {i > 0 && t('or')}
      <span className="whitespace-nowrap">
        <span className="font-medium text-foreground">{plan.name}</span> ({formatPrice(plan.price)}{perUnit(perMonth)})
      </span>
    </span>
  ))
}

export function generateStaticParams() {
  return games.map((game) => ({ slug: game.slug }))
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { locale, slug } = await params
  setLocale(locale)
  const game = localizedGame(slug, locale)
  if (!game) return {}
  return pageMetadata({ ...gameText(game, locale), path: `/games/${game.slug}`, locale })
}

export default async function GamePage({ params }: PageProps) {
  const { locale, slug } = await params
  setLocale(locale)
  const t = words()
  const path = (href: string) => localePath(locale, href)
  const game = localizedGame(slug, locale)
  if (!game) notFound()

  const line = localizedProductLine('game')
  // The cheapest plan that covers the smallest recommended setup.
  const entry = gameEntryPlan(game)
  const related = localizedGames().filter((g) => g.category === game.category && g.slug !== game.slug).slice(0, 8)
  const faqs = game.faqs.map((faq, i) => ({ id: `${game.slug}-faq-${i}`, question: faq.q, answer: faq.a }))
  // Price comparisons for this game only; most games have none (data/pricing.ts).
  const claims = gameComparisons[game.slug]
  const tableClaim = claims?.table ? comparisonLine(claims.table) : null
  // Setup guides on knowledge.wslatl.com, for the games that have them.
  const guidesUrl = gameGuidesUrl(game.slug, locale)

  return (
    <>
      <SiteHeader />

      <Main className="shell">
        <div className="lg:grid lg:grid-cols-[minmax(0,1fr)_19rem] lg:gap-14 xl:gap-20">
        <div className="min-w-0">
          <PageHeader
            title={t('games.detail.heading', { game: game.name })}
            breadcrumbs={[{ label: t('games.crumb'), href: '/games' }]}
            crumbLabel={game.name}
            path={`/games/${game.slug}`}
          >
            <p>{game.description}</p>
          </PageHeader>

          <div className="-mt-2 flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center lg:hidden">
            <Button asChild size="lg" className="h-auto min-h-11 py-2.5 text-center whitespace-normal">
              <a href={siteConfig.links.register} target="_blank" rel="noopener noreferrer">
                {t('games.detail.order', { game: game.name })}
                <span className="sr-only">{t('header.newTab')}</span>
              </a>
            </Button>
            <Button asChild size="lg" variant="outline">
              <a href="#plans">{t('games.detail.comparePlans')}</a>
            </Button>
          </div>
          <ShareGameAd game={game} className="mt-4" />
          <p className="mt-4 text-sm text-muted-foreground lg:mt-0">
            {t('games.detail.listedUnderPrefix')}{' '}
            <Link
              href={path(`/games#${slugify(game.category)}`)}
              className="text-link underline underline-offset-4 hover:text-foreground"
            >
              {game.category}
            </Link>
            {t('games.detail.listedUnderSuffix')}
          </p>
          {guidesUrl && (
            <p className="mt-2 text-sm text-muted-foreground">
              {t('games.detail.guidesIntro')}{' '}
              {/* Through SiteLink like the footer's link, so the knowledge base
                  opens in a new tab from both, as every off-site link does. */}
              <SiteLink
                href={guidesUrl}
                newTab={t('header.newTab')}
                hrefLang={locale}
                className="text-link underline underline-offset-4 hover:text-foreground"
              >
                {t('games.detail.guidesLink', { game: game.name })}
              </SiteLink>
            </p>
          )}

        <section aria-labelledby="ram-heading" className="@container mt-16">
          <h2 id="ram-heading" className="text-2xl font-semibold tracking-tight text-foreground">
            {t('games.detail.ramHeading', { game: game.name })}
          </h2>
          {/* A table when there is room (measured in rem, so enlarged text counts); stacked rows otherwise, where three columns would crush the plan names. */}
          <section
            aria-label={t('games.detail.ramCaption', { game: game.name })}
            // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- a scroll area must be reachable by keyboard
            tabIndex={0}
            className="mt-5 hidden max-w-full min-w-0 overflow-x-auto rounded-xl border @min-[36rem]:block"
          >
            <div className="min-w-[30rem]">
            <table className="w-full text-left text-sm">
              <caption className="sr-only">
                {t('games.detail.ramCaption', { game: game.name })}
              </caption>
              <thead className="bg-card/50 text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">{t('games.detail.setup')}</th>
                  <th scope="col" className="px-4 py-3 font-medium">{t('games.detail.recommendedRam')}</th>
                  <th scope="col" className="px-4 py-3 font-medium">{t('games.detail.smallestPlans')}</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {game.recommendedRam.map((row) => (
                  <tr key={row.players}>
                    <th scope="row" className="px-4 py-3.5 font-medium text-foreground">{row.players}</th>
                    <td className="px-4 py-3.5 whitespace-nowrap text-foreground/90">{row.ram}</td>
                    <td className="px-4 py-3.5 text-muted-foreground tabular-nums">
                      <PlansThatFit row={row} />
                    </td>
                  </tr>
                ))}
              </tbody>
              {tableClaim && (
                <tfoot className="border-t">
                  <tr>
                    <td colSpan={3} className="px-4 py-3 text-xs leading-relaxed text-muted-foreground">
                      {tableClaim}
                    </td>
                  </tr>
                </tfoot>
              )}
            </table>
            </div>
          </section>
          <ul className="mt-5 divide-y rounded-xl border @min-[36rem]:hidden">
            {game.recommendedRam.map((row) => (
              <li key={row.players} className="p-4">
                <p className="flex items-baseline justify-between gap-3">
                  <span className="font-medium text-foreground">{row.players}</span>
                  <span className="shrink-0 text-sm whitespace-nowrap text-foreground/90">{row.ram}</span>
                </p>
                <p className="mt-1.5 text-sm text-muted-foreground tabular-nums">
                  {t('games.detail.fits')} <PlansThatFit row={row} />
                </p>
              </li>
            ))}
            {tableClaim && <li className="p-4 text-xs leading-relaxed text-muted-foreground">{tableClaim}</li>}
          </ul>
          <p className="mt-3 text-sm text-muted-foreground">
            {t('games.detail.ramNote')}
          </p>
        </section>
        </div>

        <aside aria-label={t('games.detail.atAGlance', { game: game.name })} className="hidden lg:block">
          <div className="sticky top-24 mt-24 rounded-2xl border bg-card/30 p-6">
            {entry && (
              <>
                <p className="text-sm font-medium text-muted-foreground">{t('games.detail.hosting', { game: game.name })}</p>
                <p className="mt-2 text-sm text-muted-foreground tabular-nums">
                  {t('pricing.from')}{' '}
                  <span className="text-4xl font-bold tracking-[-0.03em] text-foreground">
                    {formatPrice(entry.plan.price)}
                  </span>
                  {perUnit(t('pricing.perMonth'))}
                </p>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground tabular-nums">
                  {entry.plan.name}: {entry.plan.cpu} {line.cpuUnit}, {entry.plan.ramGb} GB RAM,{' '}
                  {entry.plan.storageGb} GB {entry.group.storageType}
                </p>
                {entry.group.tier === 'budget' && (
                  <p className="mt-2 text-xs leading-relaxed text-muted-foreground">{t('games.detail.budgetNote')}</p>
                )}
              </>
            )}
            <Button asChild size="lg" className="mt-6 h-auto min-h-11 w-full py-2.5 text-center whitespace-normal">
              <a href={siteConfig.links.register} target="_blank" rel="noopener noreferrer">
                {t('games.detail.order', { game: game.name })}
                <span className="sr-only">{t('header.newTab')}</span>
              </a>
            </Button>
            <Button asChild size="lg" variant="outline" className="mt-2 w-full">
              <a href="#plans">{t('games.detail.comparePlans')}</a>
            </Button>
            <ul className="mt-6 space-y-2 border-t pt-5 text-sm text-muted-foreground">
              {line.included.slice(0, 3).map((item) => (
                <li key={item} className="flex gap-2.5">
                  <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-link" />
                  {item}
                </li>
              ))}
            </ul>
          </div>
        </aside>
        </div>

        <section id="plans" aria-labelledby="plans-heading" className="mt-16">
          <h2 id="plans-heading" className="text-2xl font-semibold tracking-tight text-foreground">
            {t('games.detail.plansHeading')}
          </h2>
          <p className="mt-2 max-w-2xl text-muted-foreground">{t('games.detail.plansIntro')}</p>
          {claims?.plans && <ComparisonList ids={claims.plans} className="mt-6" />}
          <div className="mt-8 space-y-12">
            {line.groups.map((group) => (
              <PlanGroupTable key={group.id} line={line} group={group} showComparisons={false} />
            ))}
          </div>
        </section>

        <div className="mt-16 grid grid-cols-1 max-w-4xl gap-12 md:grid-cols-2">
          {game.popularFor.length > 0 && (
            <section aria-labelledby="popular-heading">
              <h2 id="popular-heading" className="text-lg font-semibold tracking-tight text-foreground">
                {t('games.detail.popular', { game: game.name })}
              </h2>
              <ul className="mt-4 space-y-2.5 text-sm text-foreground/90">
                {game.popularFor.map((item) => (
                  <li key={item} className="flex gap-2.5">
                    <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-link" />
                    <span className="first-letter:uppercase">{item}</span>
                  </li>
                ))}
              </ul>
            </section>
          )}
          <section aria-labelledby="included-heading">
            <h2 id="included-heading" className="text-lg font-semibold tracking-tight text-foreground">
              {t('games.detail.included')}
            </h2>
            <ul className="mt-4 space-y-2.5 text-sm text-foreground/90">
              {line.included.map((item) => (
                <li key={item} className="flex gap-2.5">
                  <Check aria-hidden="true" className="mt-0.5 size-4 shrink-0 text-link" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        {faqs.length > 0 && (
          <section aria-labelledby="faq-heading" className="mt-16 max-w-4xl">
            <h2 id="faq-heading" className="text-2xl font-semibold tracking-tight text-foreground">
              {t('games.detail.questions', { game: game.name })}
            </h2>
            <FaqList faqs={faqs} className="mt-4" />
          </section>
        )}

        {related.length > 0 && (
          <section aria-labelledby="related-heading" className="mt-16">
            <h2 id="related-heading" className="text-lg font-semibold tracking-tight text-foreground">
              {t('games.detail.moreIn', { category: categoryInSentence[getLocale()](game.category) })}
            </h2>
            {/* No prefetch: each chip would pull a whole game page as it scrolls into view. */}
            <ul className="mt-4 flex flex-wrap gap-2">
              {related.map((g) => (
                <li key={g.slug}>
                  <Link
                    href={path(`/games/${g.slug}`)}
                    prefetch={false}
                    className="inline-block rounded-full border px-3.5 py-1.5 text-sm text-foreground/85 transition-colors hover:border-foreground/30 hover:text-foreground"
                  >
                    {g.name}
                  </Link>
                </li>
              ))}
              <li>
                <Link href={path('/games')} className="inline-block px-3.5 py-1.5 text-sm font-medium text-link hover:text-foreground">
                  {t('games.detail.allGames')}
                </Link>
              </li>
            </ul>
          </section>
        )}
      </Main>
      <Footer />
    </>
  )
}
