# The quality gate

The checks every WSLATL website must pass before a change ships, from `operations/standards/web.md`, section 7. They are shared here and an app keeps only two things: its list of key pages and its budget numbers, in `quality.config.mjs` at its root. The kit reaches an app as `platform/quality/`.

**Everything runs headless.** No check opens a browser window, on a developer's machine or in CI. Lighthouse's Chrome is started with `--headless=new` (set in the config file the runner writes, not on a command line, where an unquoted `--chrome-flags=--headless=new --no-sandbox` loses all but `--no-sandbox` and a window opens), and Playwright runs with `headless: true` whatever its defaults say. Do not pass `--headed`.

## What each check measures

Every check runs on mobile and desktop.

| Check | Command | Passes when |
| --- | --- | --- |
| Performance, accessibility, best practices, SEO | `lighthouse` | Lighthouse CI, the **mobile** and **desktop** presets, three runs per key page, the median run held to: performance 0.9 or more, accessibility 1, best practices 1, SEO 1, largest contentful paint 2500 ms or less, cumulative layout shift 0.1 or less, total blocking time 200 ms or less (the lab stand-in for INP). Every one is an error: a miss fails the build. |
| Accessibility | `axe` | axe's WCAG 2.1 A and AA rules, in Chromium at 375, 768 and 1280 wide, with `colorScheme` `dark` and again `light`: no serious or critical violation. Moderate and minor ones are listed in the report and do not fail. |
| Browsers and widths | `browsers` | Chromium, Firefox and WebKit at 375, 768 and 1280 wide: each key page answers its status, has no horizontal scroll, has no picture or table wider than the box it sits in, and logs no console error or uncaught exception. In CI each page's full-page screenshot is kept in the report, for whoever reviews a UI change. |
| Content-Security-Policy | `csp` | Each key page, fetched from the running app, sends a policy with `upgrade-insecure-requests`. It needs the app started, not a browser. See below. |
| Bundle size | `bundle` | The first-load JavaScript of each route, from Next's build (`.next/diagnostics/route-bundle-stats.json`), is within the app's budget. A route with no budget, and a budgeted route that is no longer built, fail too. |

An app may hold itself to tighter numbers (`lighthouse.cls`, `lighthouse.lcpMs`, `lighthouse.tbtMs`); a looser one is refused when the file loads. An app that measures performance some other way (a private app on a small self-hosted runner, checked against the live site with PageSpeed Insights) sets `lighthouse: { performance: false }`: Lighthouse then asserts only accessibility, best practices and SEO, at the same thresholds, and leaves out the performance score, largest contentful paint, layout shift, total blocking time and page weight. Light mode: an app gets one through `data-theme="light"` on `<html>` and a `prefers-color-scheme` block, and the `light` run of axe checks the second. An app with only a dark theme passes it by showing the same page.

## In an app

`quality.config.mjs`, at the app's root, a plain object with no imports:

```js
export default {
  // Where the built app is served. QUALITY_URL overrides it.
  base: 'http://localhost:3100',
  // The key pages. An address, or { path, status } for a page that answers something else.
  pages: ['/', '/pricing', '/games', { path: '/nope', status: 404 }],
  bundle: {
    // Bytes of first-load JavaScript, per route as Next names it ("*" is every route not listed),
    // set just above today's sizes.
    firstLoadJs: { '/[locale]': 660_000, '*': 640_000 },
  },
  // Tighter than the standard, plus the most bytes a page may transfer. All optional.
  // performance: false drops the performance score and the timing and weight limits.
  lighthouse: { totalByteWeight: 600_000 },
}
```

The app needs `@playwright/test`, `@axe-core/playwright` and `@lhci/cli` in `devDependencies`, and a script that points at the kit's folder:

```json
"quality": "node platform/quality/run.mjs"
```

Then, with the app built (`npm run build`) and started on the base address (`npm run start -- --port 3100`):

```bash
npm run quality -- bundle                      # needs the build only
npm run quality -- csp                         # needs the app started, no browser
npm run quality -- lighthouse                  # both presets; --preset=mobile or --preset=desktop for one
npm run quality -- browsers                    # three browsers, three widths
npm run quality -- axe                         # both colour schemes
```

Reports: `lighthouse-reports/mobile/` and `lighthouse-reports/desktop/` (Lighthouse's HTML and JSON), `quality-report/html/` (Playwright's report, in CI). Keep `lighthouse-reports/`, `.lighthouseci/`, `quality-report/` and `test-results/` out of git.

The `@lhci/cli` install brings `chrome-launcher@0.13`, which depends on `rimraf@3`, `glob@7` and `inflight`, all deprecated; npm's `overrides` moves `rimraf` to 6, which the old launcher still works with. An app's `package.json` has `"overrides": { "rimraf": "6.1.4" }` for it, or `node platform/tools/clean-install.mjs` fails.

## Browsers over plain HTTP

Playwright's WebKit upgrades `http://localhost` requests to `https` when the page's Content-Security-Policy has `upgrade-insecure-requests`, so the browser check fails for any app served over plain HTTP in CI. The browser job may therefore build the app without that directive. Two variables, both exact, switch it off:

- `CI=true` (GitHub Actions sets it)
- `QUALITY_PLAIN_HTTP=1`

Nothing else counts: `QUALITY_PLAIN_HTTP` set to `0` or `true`, or without `CI=true`, leaves the directive in. Set `QUALITY_PLAIN_HTTP` only on the job that builds and serves the app for the browser check, never on a release or deploy job. An app does not read the variables; it passes its policy through the kit's helper where it builds the header:

```js
import { withoutUpgrade } from './platform/quality/plain-http.mjs'

// in next.config.mjs, where the Content-Security-Policy header is built
{ key: 'Content-Security-Policy', value: withoutUpgrade(policy) }
```

The `csp` check keeps production safe: it fetches the key pages and fails when the policy is missing `upgrade-insecure-requests`. It has no exception of its own, since a build that both variables reached by mistake would have them for its check too; it refuses to run where they are set. Run it in the app's release or security check, against the build that ships.

## Browsers

- **In CI**, install what the job runs, and no more: `npx playwright install --with-deps chromium firefox webkit` (just `chromium` for the `axe` job). Lighthouse uses the runner's own Chrome.
- **On a developer's machine, nothing is downloaded.** By default only Chromium runs, through the Chrome already installed (`QUALITY_CHANNEL=msedge` for Edge). Firefox and WebKit are left to CI. `QUALITY_BROWSERS=chromium,firefox,webkit` asks for more, and fails if they are not installed. For Lighthouse set `CHROME_PATH` if Chrome is not where it looks.

## In CI

- **A public app** (free minutes): run the gate on every pull request that touches the UI, and weekly on a schedule.
- **The kit repo** (private, paid minutes): `.github/workflows/quality.yml` runs it against `test-app/`, only when `kit/quality/`, `kit/styles/`, `kit/components/` or `test-app/` change, and weekly.
- Give each workflow `concurrency` with `cancel-in-progress`.

## What is here

| File | What it is |
| --- | --- |
| `config.mjs` | The standard's numbers, the widths and colour schemes, and the loader and checker for `quality.config.mjs` |
| `lighthouse.mjs` | Builds the Lighthouse CI settings for a preset and runs `lhci autorun` with them |
| `checks.mjs` | The Playwright tests: page loads, no horizontal scroll, no picture or table wider than its box, no console errors, axe |
| `playwright.config.mjs` | One project per browser and width |
| `plain-http.mjs` | `plainHttp` and `withoutUpgrade`: the guarded way to leave `upgrade-insecure-requests` out for the browser job |
| `csp.mjs` | The `csp` check, and `upgradeProblem`, which tests one policy |
| `screenshot.mjs` | Whether a full-page picture fits under WebKit's 32767-pixel limit; a longer page gets its first screen, with a note in the report |
| `bundle.mjs` | Reads Next's route stats and holds each route to its budget |
| `run.mjs` | `node run.mjs <lighthouse \| browsers \| axe \| bundle \| csp>`, what an app's `quality` script runs |

The parsing and the settings are tested in `tests/quality.test.mjs`.
