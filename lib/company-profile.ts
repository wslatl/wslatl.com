import { legalEffectiveDate, siteConfig } from '@/config/site'
import { shortLinks } from '@/config/links'
import { legalPages, legalSlug } from '@/data/legal'
import { team } from '@/data/team'
import { faqs } from '@/data/faqs'
import { listOf, wordsFor } from '@/i18n/words'
import { fillPrices } from '@/lib/pricing'

/**
 * The company profile for the billing panel, served at /company.json.
 *
 * It is built from the same sources the pages read (config/site.ts,
 * config/links.json, data/team.ts, data/faqs.ts, data/legal.ts and the
 * English home copy), so there is no second copy of any sentence to keep in
 * step. It is English only on purpose: it is a fixed document for a program,
 * not a page for a visitor.
 *
 * Bump `version` only when the shape changes in a way a reader of the old
 * shape would misread. Adding a field does not need a new version.
 */
export const companyProfileVersion = 1

export interface CompanyProfile {
  version: typeof companyProfileVersion
  name: string
  legalName: string
  location: string
  description: string
  shortDescription: string
  website: string
  team: { name: string; role: string; bio: string }[]
  about: { heading: string; paragraphs: string[]; closing: string }
  links: Record<string, string>
  legal: Record<string, string>
  /** When each legal document takes effect (YYYY-MM-DD). The billing panel publishes a policy again when its date changes. */
  legalDates: Record<string, string>
  faqs: { id: string; question: string; answer: string }[]
  updatedAt: string
}

/**
 * Short links that are not about the company itself. `credits` (/rejectmodders)
 * is no longer linked from the site and stays only so old links still land.
 * `webHosting` (/order-web-hosting) once sent web hosting orders to a tab in
 * the billing panel; orders now go to sign-up, and it stays so old links land.
 */
const notCompanyLinks: readonly string[] = ['credits', 'webHosting']

export function buildCompanyProfile(now: Date = new Date()): CompanyProfile {
  // The profile is in English, the billing panel's language.
  const about = wordsFor('en', 'home.about')

  return {
    version: companyProfileVersion,
    name: siteConfig.name,
    legalName: siteConfig.legal.companyName,
    location: siteConfig.location,
    description: siteConfig.description,
    shortDescription: siteConfig.shortDescription,
    website: siteConfig.siteUrl,
    // The photo is left out: the profile is words, not pictures.
    team: team.map(({ name, role, bio }) => ({ name, role, bio })),
    about: {
      heading: about('heading'),
      paragraphs: listOf('home.about.paragraphs', { locale: 'en' }),
      closing: about('closing'),
    },
    links: Object.fromEntries(
      Object.entries(shortLinks)
        .filter(([key]) => !notCompanyLinks.includes(key))
        .map(([key, link]) => [key, link.url]),
    ),
    legal: Object.fromEntries(legalPages.map((page) => [legalSlug(page), `${siteConfig.siteUrl}${page.href}`])),
    legalDates: Object.fromEntries(legalPages.map((page) => [legalSlug(page), legalEffectiveDate(page.key)])),
    faqs: faqs.map(({ id, question, answer }) => ({ id, question, answer: fillPrices(answer) })),
    updatedAt: now.toISOString(),
  }
}
