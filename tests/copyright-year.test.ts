import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { CopyrightLine, lineInYear } from '@/platform/components/copyright-line'
import { footerParts } from '@/components/layout/footer-parts'
import { locales } from '@/i18n/config'
import { wordsFor } from '@/i18n/words'

describe("the footer's year", () => {
  beforeEach(() => void vi.useFakeTimers({ toFake: ['Date'], now: new Date('2031-06-01T12:00:00Z') }))
  afterEach(() => void vi.useRealTimers())

  it.each(locales)('is read when the footer is drawn, and moves on with the calendar (%s)', (locale) => {
    const { legal } = footerParts(locale, wordsFor(locale))
    expect(legal).toContain('© 2031 WSLATL LLC')
    expect(lineInYear(legal, 2032)).toBe(legal.replace('2031', '2032'))
  })

  it('never goes back for a clock that is behind', () => {
    expect(lineInYear('© 2031 WSLATL LLC.', 1970)).toBe('© 2031 WSLATL LLC.')
  })

  it("is the build's in the server's markup, so the page hydrates unchanged", () => {
    expect(renderToStaticMarkup(createElement(CopyrightLine, { text: '© 2030 WSLATL LLC.' }))).toBe('© 2030 WSLATL LLC.')
  })
})
