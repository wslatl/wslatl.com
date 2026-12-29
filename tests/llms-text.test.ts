import { describe, expect, it, vi } from 'vitest'
import { GET, dynamic } from '@/app/llms.txt/route'
import robots from '@/app/robots'
import { emails } from '@/config/emails'
import { siteConfig } from '@/config/site'
import { footerColumns } from '@/data/footer'
import { legalPages } from '@/data/legal'
import { productLines, webHosting } from '@/data/pricing'
import { services } from '@/data/services'
import { uptimeTargets } from '@/data/sla'
import { locales } from '@/i18n/config'
import { isRootFile } from '@/i18n/routing'
import { wordsFor } from '@/i18n/words'
import { buildLlmsText } from '@/lib/llms-text'
import { formatPrice } from '@/lib/pricing'
import sitemap from '@/lib/sitemap-entries'

vi.mock('server-only', () => ({}))

const text = buildLlmsText()
const lines = text.split('\n')

describe('/llms.txt', () => {
  it('is plain text, written at build time, and never given a language', async () => {
    expect(dynamic).toBe('force-static')
    expect(isRootFile('/llms.txt')).toBe(true)
    const response = GET()
    expect(response.headers.get('content-type')).toBe('text/plain; charset=utf-8')
    expect(await response.text()).toBe(text)
  })

  it('follows llmstxt.org: one title, a summary, then only links under each heading', () => {
    expect(lines[0]).toBe(`# ${siteConfig.brand}`)
    expect(lines[2]).toBe(`> ${siteConfig.description}`)
    expect(lines.filter((line) => line.startsWith('# '))).toHaveLength(1)
    const lists = text.split(/^## .+$/m).slice(1).flatMap((section) => section.trim().split('\n'))
    expect(lists.filter((line) => !/^- \[[^\]]+\]\(https:\/\/[^)\s]+\): \S/.test(line))).toEqual([])
  })

  it('lists every plan at its price, so none can go stale', () => {
    const plans = [...productLines.flatMap((line) => line.groups.flatMap((group) => group.plans)), ...webHosting.plans]
    for (const { name, price } of plans) {
      const line = lines.filter((entry) => entry.startsWith(`- ${name}: `))
      expect(line, name).toHaveLength(1)
      expect(line[0]).toMatch(new RegExp(`, ${formatPrice(price).replace(/[$.]/g, '\\$&')} a month$`))
    }
    // No price in it that is not a plan's or a starting price of one.
    const known = new Set(plans.map(({ price }) => formatPrice(price)))
    expect([...text.matchAll(/\$\d+(?:\.\d+)?/g)].map(([price]) => price).filter((price) => !known.has(price))).toEqual([])
  })

  it('names every service, uptime target and policy', () => {
    for (const { title } of services) expect(text).toContain(`- ${title}: `)
    for (const { label, target } of uptimeTargets) expect(text).toContain(`- ${label}: ${target}`)
    for (const { title, href } of legalPages) expect(text).toContain(`[${title}](${siteConfig.siteUrl}${href})`)
  })

  it('links only to pages the sitemap lists, when it links to this site', () => {
    const pages = new Set(sitemap().map(({ url }) => new URL(url).href))
    const own = [...text.matchAll(/\]\((https:\/\/wslatl\.com[^)]*)\)/g)].map(([, url]) => new URL(url))
    expect(own.length).toBeGreaterThan(0)
    expect(own.filter((url) => !pages.has(new URL(url.pathname, url).href)).map(String)).toEqual([])
  })

  it('holds no email address, unfilled token or missing word', () => {
    expect(text).not.toContain('@')
    for (const address of Object.values(emails)) expect(text).not.toContain(address)
    expect(text).not.toMatch(/\{\w+\}|undefined|null|localhost|\/admin/)
  })

  it('is linked from the footer in every language', () => {
    for (const locale of locales) {
      const links = footerColumns(wordsFor(locale), locale, legalPages).flatMap((column) => column.links)
      expect(links, locale).toContainEqual({ label: 'llms.txt', href: '/llms.txt', external: true })
    }
  })
})

describe('robots.txt', () => {
  it('lets every crawler in, AI ones included, with no rule for any one of them', () => {
    expect(robots()).toEqual({ rules: { userAgent: '*', allow: '/' }, sitemap: `${siteConfig.siteUrl}/sitemap.xml` })
  })
})
