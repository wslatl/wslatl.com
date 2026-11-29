import { defineConfig, devices } from '@playwright/test'
import { browsersFrom, loadQuality, WIDTHS } from './config.mjs'

const quality = await loadQuality()
const { browsers, channel } = browsersFrom(process.env)

/** One project per browser and width, named like "firefox-phone". */
const projects = browsers.flatMap((browser) =>
  WIDTHS.map(({ name, width, height }) => ({
    name: `${browser}-${name}`,
    use: {
      // Only the engine and the viewport: a device preset would swap the
      // user agent and touch settings between widths.
      ...devices[{ chromium: 'Desktop Chrome', firefox: 'Desktop Firefox', webkit: 'Desktop Safari' }[browser]],
      viewport: { width, height },
      ...(browser === 'chromium' && channel ? { channel } : {}),
    },
  })),
)

export default defineConfig({
  testDir: import.meta.dirname,
  testMatch: 'checks.mjs',
  outputDir: 'quality-report/results',
  fullyParallel: true,
  forbidOnly: Boolean(process.env.CI),
  retries: process.env.CI ? 1 : 0,
  workers: process.env.CI ? 2 : undefined,
  reporter: process.env.CI ? [['list'], ['html', { outputFolder: 'quality-report/html', open: 'never' }]] : [['list']],
  use: {
    baseURL: quality.base,
    // Never a visible window, whatever a --headed flag or a default says.
    headless: true,
    // Text that fades in is checked as it ends up, not halfway through.
    reducedMotion: 'reduce',
  },
  projects,
})
