import { describe, expect, it } from 'vitest'
import quality from '../quality.config.mjs'
import { normalizeQuality } from '../scripts/quality/config.mjs'
import { lhciConfig } from '../scripts/quality/lighthouse.mjs'

const settings = normalizeQuality(quality, {})
const matrix = (preset: 'mobile' | 'desktop') =>
  (lhciConfig(settings, preset).ci.assert as { assertMatrix: { matchingUrlPattern: string; assertions: Record<string, [string, Record<string, number>]> }[] })
    .assertMatrix

describe('the quality gate, as this site sets it', () => {
  it('holds a known miss to its own numbers on its own page, and every other page to the standard', () => {
    for (const preset of ['mobile', 'desktop'] as const) {
      const [rest, partners] = matrix(preset)
      const url = (path: string) => `${settings.base}${path}`
      expect(new RegExp(partners.matchingUrlPattern).test(url('/partners'))).toBe(true)
      expect(new RegExp(rest.matchingUrlPattern).test(url('/partners'))).toBe(false)
      for (const path of ['/', '/pricing', '/partners/vulnradar']) {
        expect(new RegExp(rest.matchingUrlPattern).test(url(path)), path).toBe(true)
        expect(new RegExp(partners.matchingUrlPattern).test(url(path)), path).toBe(false)
      }
      expect(rest.assertions['largest-contentful-paint'][1].maxNumericValue).toBe(2500)
      expect(rest.assertions['categories:performance'][1].minScore).toBe(0.9)
      expect(partners.assertions['largest-contentful-paint'][1].maxNumericValue).toBeLessThanOrEqual(5000)
    }
  })

  it('refuses a known miss with no reason, off the key pages, or past twice the standard', () => {
    const miss = { path: '/partners', lcpMs: 3000, performance: 0.85, why: 'tracked in PLAN.md' }
    const withMiss = (change: object) => normalizeQuality({ ...quality, lighthouse: { ...quality.lighthouse, knownMisses: [{ ...miss, ...change }] } }, {})
    expect(() => withMiss({})).not.toThrow()
    expect(() => withMiss({ why: '' })).toThrow(/needs a reason/)
    expect(() => withMiss({ path: '/not-a-key-page' })).toThrow(/not one of the key pages/)
    expect(() => withMiss({ lcpMs: 9000 })).toThrow(/at most 5000/)
    expect(() => withMiss({ performance: 0.95 })).toThrow(/below the standard/)
  })
})
