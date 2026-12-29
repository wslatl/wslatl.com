import { shortLinks } from '@/config/links'
import { siteConfig } from '@/config/site'
import { games } from '@/data/games'
import { legalPages } from '@/data/legal'
import { productLines, webHosting, type PlanGroup, type ProductLine } from '@/data/pricing'
import { services } from '@/data/services'
import { uptimeTargets } from '@/data/sla'
import { wordsFor } from '@/i18n/words'
import { knowledgeBaseUrl } from '@/lib/knowledge-base'
import { brandText, careersText, gamesText, homeText, legalIndexText, partnersText, pricingText, type PageText } from '@/lib/page-text'
import { formatGb, formatPrice, formatStorageMb, formatTraffic } from '@/lib/pricing'

const link = (name: string, url: string, note: string) => `- [${name}](${url}): ${note}`
const onSite = (path: string) => `${siteConfig.siteUrl}${path}`
const page = (path: string, { title, description }: PageText) => link(title, onSite(path), description)

function groupLines(line: ProductLine, group: PlanGroup): string {
  const plans = group.plans.map((plan) => {
    const traffic = formatTraffic(plan)
    const specs = [
      `${plan.cpu} ${line.cpuUnit}`,
      `${formatGb(plan.ramGb)} RAM`,
      `${formatGb(plan.storageGb)} ${group.storageType}`,
      ...(traffic ? [`${traffic} traffic a month`] : []),
    ]
    return `- ${plan.name}: ${specs.join(', ')}, ${formatPrice(plan.price)} a month`
  })
  return `${group.label}. ${group.description}\n\n${plans.join('\n')}`
}

/**
 * /llms.txt in the llmstxt.org format: a title, a summary, the facts, then
 * lists of links. Every fact comes from the data and English copy the pages
 * read, so a new price or plan shows here with the same deploy. English only,
 * like /company.json. Email addresses stay out of it (config/emails.ts).
 */
export function buildLlmsText(): string {
  const home = wordsFor('en', 'home')
  const pricing = wordsFor('en', 'pricing')

  return `${[
    `# ${siteConfig.brand}`,
    `> ${siteConfig.description}`,
    `${siteConfig.brand} is run by ${siteConfig.legal.companyName} (${siteConfig.location}). ${home('howItWorks.intro')}`,
    'What we host:',
    services.map((service) => `- ${service.title}: ${service.description} ${service.features.join('. ')}.`).join('\n'),
    `${pricing('custom.heading')}. ${pricing('custom.body')}`,
    pricing('web.build'),
    'How ordering works:',
    (['0', '1', '2'] as const).map((n) => `- ${home(`howItWorks.steps.${n}.title`)}: ${home(`howItWorks.steps.${n}.description`)}`).join('\n'),
    // Not the pricing page's intro, which speaks of monthly billing only: Terms 4.1 (billing cycles), 4.6 (taxes).
    'Prices are per month in US dollars, before any tax. Services are billed in advance on the billing cycle the client picks at signup, and the cycles on offer depend on the service. Any price increase comes with at least 30 days of written notice.',
    ...productLines.flatMap((line) => line.groups.map((group) => groupLines(line, group))),
    `${pricing('lines.web')}. ${pricing('web.intro')}`,
    webHosting.plans
      .map((plan) => `- ${plan.name}: ${formatStorageMb(plan.storageMb)} storage, ${plan.emailAccounts} email accounts, ${formatPrice(plan.price)} a month`)
      .join('\n'),
    'Monthly uptime targets:',
    uptimeTargets.map(({ label, target }) => `- ${label}: ${target}`).join('\n'),

    '## Pages',
    [
      page('/', homeText('en')),
      page('/pricing', pricingText('en')),
      page('/games', gamesText('en')),
      page('/partners', partnersText('en')),
      page('/careers', careersText('en')),
      page('/brand', brandText('en')),
      page('/legal', legalIndexText('en')),
    ].join('\n'),

    '## Contact',
    [
      link(home('contact.options.discord.title'), shortLinks.discord.url, home('contact.options.discord.description')),
      link(home('contact.options.billing.title'), shortLinks.billing.url, home('contact.options.billing.description')),
      link(home('contact.requestAccess'), shortLinks.register.url, home('howItWorks.steps.0.description')),
      link('Contact section', onSite(siteConfig.paths.contact), 'Every way to reach us, email included.'),
      link('Status page', shortLinks.status.url, 'Whether our services are up.'),
      link('Setup guides', knowledgeBaseUrl('en'), 'Our knowledge base.'),
    ].join('\n'),

    '## Policies',
    legalPages.map(({ title, href, metaDescription }) => link(title, onSite(href), metaDescription)).join('\n'),

    '## Supported games',
    games.map(({ name, slug, tagline }) => link(name, onSite(`/games/${slug}`), tagline)).join('\n'),
  ].join('\n\n')}\n`
}
