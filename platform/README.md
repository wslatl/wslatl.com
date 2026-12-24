# platform/

This folder is a copy of one version of WSLATL's shared kit, from the private repo `wslatl/platform`. So are `scripts/serve.mjs` and `scripts/updater/`.

**Do not edit these files here.** `npm run platform:check` fails when any of them differs from the version in `platform/VERSION`. Make the change in the kit, release a new kit version, then run `npm run platform:sync -- <version>` in this app.

`platform/MANIFEST.json` lists every file the kit owns in this app, with a hash of each.

What is where: `components/` and `styles/` (the look), `i18n/` (the five languages: the proxy step, the request config, the picker, SEO and the kit's own words), `admin/` (the admin, in the same five languages), `brand/` (the profile logo for crops and circles, `brand/README.md`), `csp/` (the public pages' Content-Security-Policy, with no `'unsafe-inline'` for scripts), `og/` (share cards), `sitemap/` (the styled sitemap), `email/` (the shared email template), `quality/` (the website quality gate: Lighthouse, axe, three browsers at three widths, and the bundle budgets), and `tools/` (sync, the kit check, and `i18n-check.mjs`, which CI runs on this app's translations). Each folder's README says how an app uses it.
