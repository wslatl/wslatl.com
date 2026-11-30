// The browser checks, driven by the app's page list (quality.config.mjs).
// Playwright runs this file once for every browser and width in
// playwright.config.mjs.
//
//   Every project:  each key page loads, fits the width (no horizontal
//                   scroll) and logs no console error or uncaught exception.
//   "@axe" tests:   Chromium only, once per colour scheme: no serious or
//                   critical WCAG 2.1 A or AA violation. Moderate and minor
//                   ones are listed in the report and do not fail the run.
import { AxeBuilder } from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { AXE_FAILING_IMPACTS, AXE_TAGS, COLOR_SCHEMES, loadQuality } from './config.mjs'
import { fullPageFits, WEBKIT_MAX_PIXELS } from './screenshot.mjs'

const { pages } = await loadQuality()

/**
 * Waits for the web fonts, so text is measured and contrast is judged as it
 * ends up, not in the fallback font.
 * @param {import('@playwright/test').Page} page
 */
async function settle(page) {
  await page.evaluate(() => document.fonts.ready.then(() => undefined))
}

for (const { path, status } of pages) {
  test(`${path} loads, fits the width and logs no error`, async ({ page }, testInfo) => {
    /** @type {string[]} */
    const problems = []
    page.on('console', (message) => {
      if (message.type() === 'error') problems.push(`console error: ${message.text()} ${message.location().url}`.trim())
    })
    page.on('pageerror', (error) => problems.push(`uncaught: ${error.message}`))

    const response = await page.goto(path, { waitUntil: 'load' })
    expect(response?.status(), `${path} should answer ${status}`).toBe(status)
    await settle(page)

    const { content, window, wide, spill } = await page.evaluate(() => {
      const width = document.documentElement.clientWidth
      // The outermost elements whose right edge passes the window, so a
      // failure names what to fix rather than only how wide the page is. One
      // inside a box that clips or scrolls sideways (a marquee, a table's
      // scroll wrapper) cannot widen the page, so it is not named; the box is,
      // if it sticks out itself.
      // oxlint-disable-next-line unicorn/consistent-function-scoping -- it runs in the page, where nothing from this file exists
      const clipped = (/** @type {Element} */ element) => {
        for (let up = element.parentElement; up && up !== document.body; up = up.parentElement) {
          if (getComputedStyle(up).overflowX !== 'visible') return true
        }
        return false
      }
      const past = [...document.body.querySelectorAll('*')].filter((element) => element.getBoundingClientRect().right > width + 1 && !clipped(element))
      const outermost = past.filter((element) => !past.includes(/** @type {Element} */ (element.parentElement)))
      // oxlint-disable-next-line unicorn/consistent-function-scoping -- it runs in the page, where nothing from this file exists
      const name = (/** @type {Element} */ element) =>
        `<${element.tagName.toLowerCase()}${element.id ? ` id="${element.id}"` : ''}${element.getAttribute('class') ? ` class="${String(element.getAttribute('class')).slice(0, 80)}"` : ''}> ${Math.round(element.getBoundingClientRect().right)}px`
      // A picture or a table wider than the box it sits in. A box that clips
      // it hides the overflow, but it is the same WebKit sizing fault (an item
      // grown to its content's natural width) that stretches a page when
      // nothing clips, and it shows as a banner cropped to the wrong part.
      const spilling = [...document.body.querySelectorAll('img, video, canvas, table')].filter((element) => {
        const box = element.parentElement?.getBoundingClientRect()
        const own = element.getBoundingClientRect()
        return box !== undefined && own.width > 0 && own.right > box.right + 1
      })
      return {
        content: Math.max(document.documentElement.scrollWidth, document.body.scrollWidth),
        window: width,
        wide: outermost.slice(0, 5).map(name),
        spill: spilling.slice(0, 5).map((element) => `${name(element)} in a box ending at ${Math.round(element.parentElement?.getBoundingClientRect().right ?? 0)}px`),
      }
    })
    expect.soft(spill, `${path}: a picture or table is wider than its box`).toEqual([])
    expect(content, `${path} is ${content}px wide in a ${window}px window: a horizontal scroll bar. Past the edge: ${wide.join(', ') || 'nothing measurable'}`).toBeLessThanOrEqual(window)
    expect(problems, `${path} logged errors`).toEqual([])

    // For the people who review UI changes: a full-page picture of each, in the
    // report. A page past WebKit's picture limit gets its first screen (screenshot.mjs).
    if (process.env.CI) {
      const { height, scale } = await page.evaluate(() => ({ height: document.documentElement.scrollHeight, scale: globalThis.devicePixelRatio }))
      const fullPage = fullPageFits(height, scale)
      if (!fullPage) {
        testInfo.annotations.push({ type: 'screenshot', description: `${path} is ${height}px tall at ${scale}x, past WebKit's ${WEBKIT_MAX_PIXELS}-pixel picture limit: the first screen only` })
      }
      await testInfo.attach('screenshot', { body: await page.screenshot({ fullPage }), contentType: 'image/png' })
    }
  })
}

for (const colorScheme of COLOR_SCHEMES) {
  test.describe(`axe, ${colorScheme} colour scheme`, { tag: '@axe' }, () => {
    test.use({ colorScheme: /** @type {'dark' | 'light'} */ (colorScheme) })

    for (const { path, status } of pages) {
      test(`${path} has no serious or critical violation`, async ({ page, browserName }, testInfo) => {
        test.skip(browserName !== 'chromium', 'axe runs in Chromium; the other engines are for layout and errors')

        const response = await page.goto(path, { waitUntil: 'load' })
        expect(response?.status(), `${path} should answer ${status}`).toBe(status)
        await settle(page)

        const { violations } = await new AxeBuilder({ page }).withTags([...AXE_TAGS]).analyze()
        const failing = violations.filter((violation) => AXE_FAILING_IMPACTS.some((impact) => impact === violation.impact))
        const minor = violations.filter((violation) => !failing.includes(violation))
        if (minor.length > 0) {
          testInfo.annotations.push({ type: 'axe, not failing', description: minor.map((v) => `${v.id} (${v.impact}, ${v.nodes.length})`).join(', ') })
        }

        const detail = failing.map((violation) => `${violation.id} (${violation.impact}): ${violation.help}\n    ${violation.nodes.map((node) => node.target.join(' ')).join('\n    ')}`)
        expect(detail, `${path} in the ${colorScheme} scheme`).toEqual([])
      })
    }
  })
}
