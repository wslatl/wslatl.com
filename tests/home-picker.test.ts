import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { Hero } from '@/components/sections/hero'
import { productLines } from '@/data/pricing'
import { formatPrice } from '@/lib/pricing'

/**
 * The plan picker beside the slogan reads data/pricing.ts and nothing else:
 * no plan name, spec or price is written into the page's own code.
 */
describe("the home page's plan picker", () => {
  const html = renderToStaticMarkup(createElement(Hero))
  const vps = productLines.find((line) => line.id === 'vps')
  const budget = vps?.groups.find((group) => group.tier === 'budget')

  it('lists the Budget VPS plans, with the prices from the pricing data', () => {
    expect(budget?.plans.length).toBeGreaterThan(0)
    for (const plan of budget?.plans ?? []) {
      expect(html).toContain(plan.name)
      expect(html).toContain(formatPrice(plan.price))
    }
  })

  it('puts Budget before Premium, and chooses the popular plan first', () => {
    expect(html.indexOf('Budget')).toBeGreaterThan(-1)
    expect(html.indexOf('Budget')).toBeLessThan(html.indexOf('Premium'))
    const popular = budget?.plans.find((plan) => plan.popular)
    expect(html).toContain(`Continue with ${popular?.name}`)
  })

  it('continues by a link to /register, so no form has to leave the site', () => {
    // A form posting to /register is blocked: its redirect to billing breaks form-action 'self'.
    expect(html).not.toMatch(/<form/)
    expect(html).toMatch(/<a href="\/register\?tier=[^"&]+&amp;plan=[^"&]+"/)
  })
})
