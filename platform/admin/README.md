# platform/admin/

The admin every app shares: the sign-in card, the header and page around signed-in pages, the Updates page with its release notes, the notices, sign-out, and the server side behind them. It looks exactly like the main website's admin, and it lives at `/admin` in every app.

An app adds a few short files under `app/admin/` that re-export from here, and the kit does the rest. Where these say `@/platform/`, use the path from the file to the app's `platform/` folder if `@/` is not the app's root (the notification site maps `@/` to `src/`).

## On the shared password

`admin: { auth: 'password' }` in `platform.config.mjs`: the main website, the knowledge base and the notification site. The notification site uses it so the owner can still sign in when mail is down.

| File in the app | What it holds |
| --- | --- |
| `app/admin/layout.tsx` | `import '../globals.css'`<br>`export { default, metadata, viewport } from '@/platform/admin/pages/layout'` |
| `app/admin/(signed-in)/layout.tsx` | `export { default } from '@/platform/admin/pages/signed-in-layout'` |
| `app/admin/(signed-in)/page.tsx` | `export { default, generateMetadata } from '@/platform/admin/pages/updates'` |
| `app/admin/login/page.tsx` | `export { default, generateMetadata } from '@/platform/admin/pages/login'` |
| `app/admin/not-found.tsx` | `export { default, generateMetadata } from '@/platform/admin/pages/not-found'` |
| `app/admin/error.tsx` | `'use client'`<br>`export { default } from '@/platform/admin/pages/error'` |
| `app/admin/[...missing]/page.tsx` | `export { default, generateMetadata } from '@/platform/admin/pages/missing'` |
| `app/admin/api/login/route.ts` | `export { GET, POST } from '@/platform/admin/routes/login'` |
| `app/admin/api/logout/route.ts` | `export { GET, POST } from '@/platform/admin/routes/logout'` |
| `app/admin/api/update/route.ts` | `export { GET, POST } from '@/platform/admin/routes/update'` |
| `app/admin/api/adopt-updater/route.ts` | `export { GET, POST } from '@/platform/admin/routes/adopt-updater'` |
| `app/admin/api/language/route.ts` | `export { GET, POST } from '@/platform/admin/routes/language'` |
| `app/admin/(signed-in)/loading.tsx` | `export { PageLoading as default } from '@/platform/admin/pages/loading'` |

`app/admin/layout.tsx` is a root layout, beside the public site's own, so the app has no `app/layout.tsx` above both. `(signed-in)` is a route group: it adds nothing to the address.

**From kit v0.1:** add `app/admin/api/language/route.ts`, which the language menus post to, and re-export `generateMetadata` rather than `metadata` from `pages/not-found`. A file that still names `metadata` builds, with that 404's tab title in English. Without the route file the menus could never change the language, so `npm run platform:check` fails until it is there, and says what to write in it.

An admin with more pages than Updates, as the knowledge base's has, puts its own overview at `app/admin/(signed-in)/page.tsx`, the Updates page at `app/admin/(signed-in)/updates/page.tsx`, and lists them in `admin.nav`. Its own pages call `admin.signedInPage()` first. Its own routes make one call first, `admin.signedInRoute(request)` for a GET and `admin.signedInPost(request)` for a POST, which checks in this order: a 404 while the admin is off, whatever is sent; then where the request came from and its type; then who is signed in; and only then the body, so a signed-out POST costs no body read. Never call `checkPost()` before it: on its own it answers a malformed request with a 403, 415 or 413 even while the admin is off, which tells a prober the admin is there. `signedInPost` takes `{ maxBytes }` for a route that takes more than 4 KB, and hands back the body. All three hand back `locale`, the admin's language (below), and both routes hand back `settings`, in which `github` is null while updates are off and `updatesOff` says why, so a route that uses the token itself (the knowledge base's saving to its repository, say) checks it first:

```ts
import { getTranslations } from 'next-intl/server'
import { admin } from '@/platform/admin/app'

export async function POST(request: Request) {
  const checked = await admin.signedInPost(request, { maxBytes: 64 * 1024 })
  if ('response' in checked) return checked.response
  const { user, settings, locale, body } = checked
  const t = await getTranslations({ locale, namespace: 'kbAdmin.errors' })
  // ...
}
```

**Moving onto the kit:** the password is normalised to NFC before scrypt, so one hashed by older code that did not do that, with a decomposed accent or a character such as the Angstrom sign, stops matching until it is hashed again with `npm run admin:hash`.

## On WSLATL Access

`admin: { auth: 'access' }`: staff sign in with their own account in Access, the same files as on the shared password. Until `ACCESS_URL` is set in `.env`, the shared password goes on working, so take the release first and connect after.

1. In Access, an owner opens Apps and chooses Connect on the app. Its address there must have the app's own host.
2. Put the three lines it shows in `.env`, and restart: `ACCESS_URL`, `ACCESS_CLIENT_ID`, `ACCESS_CLIENT_SECRET`.
3. In Access, give each person a role in the app: an editor gets `user.mayUpdate` false, an admin true. Updates check it already; an app checks it on whatever else only an admin may do.

Access is asked about each session at most once a minute, so a change there, a sign-out included, works here within a minute. While Access cannot be reached, someone it had let in stays for up to 10 minutes after its last answer, and nobody new gets in. **If Access is down and the admin is needed,** take `ACCESS_URL` out of `.env` and restart: the shared password works again, if its two settings are still there. With `ACCESS_URL` set, the password never works.

A session here lasts 12 hours at most, counted by the site from a signed time in the cookie, whatever Access says of its token. A sign-out ends it for good, and under `npm run serve` past a restart too, even if Access could not be told. Sign-ins coming back from Access are counted per address before Access is asked: 10 that fail in 15 minutes, and the next waits.

An app with accounts of its own keeps `auth: 'custom'` and wraps its check, `createAdmin({ config, auth: accessOr(staffCheck) })`: Access once `ACCESS_URL` is set, its own sign-in until then. It adds `app/admin/login/page.tsx` (`admin.SignIn`, `admin.signInMetadata`) and the routes `app/admin/api/login` and `logout` (`admin.routes.login`, `admin.routes.logout`), which answer 404 until then. `accessOr`'s second argument turns who Access says it is into who they are in the app. It can take updates away from them, and never give them. Code that reads the app's own session cookie outside the kit, such as a Server Action, asks `accessUser(cookie, env)` for the `ACCESS_COOKIE` while `usesAccess(env)`.

A change a stolen session must not make on its own asks for the password again. On Access there is none to ask for: `accessConfirmed(cookie, env)` says whether they had signed in to Access in the last 15 minutes when this session was made, and `accessConfirmUrl(env)` is the address on this site where they do it again, which ends in a new session here. The time is fixed when a session is made, so signing in again never vouches for an old copy. The kit's own `stepUp` dialog asks for a password only, so an app shows that link itself.

Signing out ends the session here, and not the one in Access, which other apps may be using. The sign-in page says so, with a link to sign out there too.

## On the app's own accounts

`admin: { auth: 'custom' }`: the status site, whose staff accounts have 2FA. The app writes its check once, as an `AdminAuth`:

```ts
// lib/admin.ts
import 'server-only'
import config from '@/platform.config.mjs'
import { createAdmin, type AdminAuth } from '@/platform/admin/server'

const staffCheck: AdminAuth = {
  kind: 'custom',
  // Each problem names a setting, never its value. While there is one, every admin address answers 404.
  problems: (env) => (env.SQLITE_PATH ? [] : ['SQLITE_PATH is not set.']),
  // Who sent the request, or null. A bad, forged or expired cookie is null, never an error.
  async user(request) {
    const staff = await staffFromSession(request.cookie('status_session'))
    return staff ? { name: staff.email, mayUpdate: staff.role === 'superadmin', locale: staff.locale } : null
  },
  // Optional: keeps the language the admin's menu picks for whoever is signed in.
  async saveLocale(request, locale) {
    await setStaffLocale(request.cookie('status_session'), locale)
  },
  signInPath: '/admin/sign-in',
  signOutPath: '/admin/api/sign-out',
}

export const admin = createAdmin({ config, auth: staffCheck })
```

`user()` gets the request's headers and its cookies (`request.cookie(name)`), and `.env` as `env`. `name` goes into the server log and the update request. `mayUpdate: false` lets an account see the Updates page but not install or copy anything. `locale` is the account's own language, for an app that keeps one per account: one of `'en'`, `'es'`, `'fr'`, `'de'` and `'pt'`, exactly so. It comes first, before the admin's language cookie (below); left out, or any other value, and the cookie decides, then English. `saveLocale(request, locale, env)` keeps the one the menu picks for the account. Without it, the menu sets only the cookie, which is all an account with no language of its own needs; for an account that has one, which comes first, the menu could change nothing, so it says so plainly instead (a 409, and a line in the server log), and the cookie stays as it was. A throw in `saveLocale` is a failed change too: the menu says so, and the cookie stays as it was. Left out, the sign-in page is `/admin/login` and Sign out posts to `/admin/api/logout`.

| File in the app | What it holds |
| --- | --- |
| `app/admin/layout.tsx` | `import '../globals.css'`<br>`import { admin } from '@/lib/admin'`<br>`import { adminLayout } from '@/platform/admin/pages/layout'`<br>`export { metadata, viewport } from '@/platform/admin/pages/layout'`<br>`export default adminLayout(admin)` |
| `app/admin/not-found.tsx`, `error.tsx`, `[...missing]/page.tsx` | The same as on the shared password |
| `app/admin/(signed-in)/layout.tsx` | `import { admin } from '@/lib/admin'`<br>`export default admin.SignedInLayout` |
| `app/admin/(signed-in)/updates/page.tsx` | `import { admin } from '@/lib/admin'`<br>`export default admin.Updates`<br>`export const generateMetadata = admin.updatesMetadata` |
| `app/admin/api/update/route.ts` | `import { admin } from '@/lib/admin'`<br>`export const { GET, POST } = admin.routes.update` |
| `app/admin/api/adopt-updater/route.ts` | `import { admin } from '@/lib/admin'`<br>`export const { GET, POST } = admin.routes.adoptUpdater` |
| `app/admin/api/language/route.ts` | `import { admin } from '@/lib/admin'`<br>`export const { GET, POST } = admin.routes.language` |

The layout made from the app's own admin puts the page's `<html lang>` in the account's own language. The shared one, which a v0.1 app's `layout.tsx` still re-exports, knows only the cookie: the page's words are still in the account's language, its `lang` in the cookie's.

The app keeps its own sign-in page and its own sign-in and sign-out routes. Its sign-in page sits on the same card as everyone's: `import { AdminCard } from '@/platform/admin/components/card'`. The kit's own sign-in and sign-out routes answer 404 for it, and so do the ready-made files under `pages/` and `routes/` that need a check, with the reason in the server log. Its sign-out route ends whatever live session its cookie holds, even one whose account has since left the admin list, so it does not start with `admin.signedInPost`, whose 401 would leave that session alive: it answers 404 while `admin.settings()` is null, then runs `checkPost(request, { site: config.url })`, then ends the session. It answers with a 2xx only once the session is ended: for anything else, the Sign out button stays on the page and says the sign-out did not happen.

Its own cookies stay its own: the shared password's session cookie and the ended sessions (below) are the shared password's alone. Everything else here holds for it too, the proxy's HTTPS redirect and the admin's Content Security Policy included, so its own pages under `/admin` may have no inline `style` attribute and no `<script>` or `<style>` that Next did not write. Its `instrumentation.ts` checks its own admin as the server starts:

```ts
import { quietRouterStateErrors, serverStarting } from '@/platform/admin/instrumentation'

export async function register() {
  if (!serverStarting()) return
  quietRouterStateErrors()
  const { admin } = await import('@/lib/admin')
  await admin.settings()
}
```

## Elsewhere in the app

- **`next.config.mjs`**: `import { adminHeaders, buildInfoEnv, outsideAdmin } from './platform/admin/next.mjs'`, then `env: buildInfoEnv()` and `...adminHeaders()` in `headers()`. The first writes the release and commit into the build, and nothing else; the second keeps every admin address out of search. The app's own Content-Security-Policy goes on `{ source: outsideAdmin }`, never on `/:path*`: the admin gets a stricter one from the proxy, and two policies on one page would both apply. Its other security headers can stay on `/:path*`.
- **`proxy.ts`**, first thing, `secureRequest` from `@/platform/admin/proxy`, with the app's own address:

  ```ts
  import { NextResponse, type NextRequest } from 'next/server'
  import platform from './platform.config.mjs'
  import { handOn, secureRequest } from '@/platform/admin/proxy'

  export function proxy(request: NextRequest) {
    const answered = secureRequest(request, { url: platform.url })
    if (answered) return answered
    // The app's own rewrites, if it has any, each with handOn(request).
    return NextResponse.next(handOn(request))
  }

  export const config = { matcher: ['/((?!_next/).*)'] }
  ```

  In order, it sends a visitor who came over plain HTTP to HTTPS, answers 405 to a request naming a Server Action and to any method but GET and HEAD (except a POST to the admin's routes), and lets an admin page or route through with the admin's Content Security Policy and a fresh nonce (below). For a public page it gives null, and the app goes on, passing `handOn(request)` to every `NextResponse.next()` and `NextResponse.rewrite()`: it drops a Content-Security-Policy header the visitor sent, which Next would otherwise take a page's nonce from. The matcher must cover every page and the admin. An app with POST routes of its own passes them all: `secureRequest(request, { url: platform.url, postRoutes: [...adminPostRoutes, '/admin/api/guides/save'] })`. Its rewrites leave the admin alone: `isAdminPath(pathname)`. `redirectToHttps` and `refuseUnsafeRequests` are there on their own too, for a proxy that needs the steps apart.
- **An app that uses Server Actions on purpose**, as the status site does, names the addresses whose pages post them: `secureRequest(request, { url: platform.url, serverActions: ['/admin'] })`, each with everything under it (`['/']` is every page). There, a POST naming a Server Action gets through once it shows it came from a page on the same site (Origin, and Sec-Fetch-Site when the browser sends it), and gets a 403 otherwise. Anywhere else, and by any other method, it is still a 405, and so is a form that posts an action before its page's script has run. Every other rule stays as it was.
- **`instrumentation.ts`** at the app's root, on the shared password: `export { register } from '@/platform/admin/instrumentation'`. It checks the admin's settings once, as the server starts, so a problem is in the log before anyone visits `/admin`, and keeps Next's errors for a router state header it cannot read out of the log (below). With its own accounts, or a `register()` of its own, the app calls `serverStarting()`, `quietRouterStateErrors()` and its admin's `settings()` there (above).
- **`package.json`**: `"admin:hash": "node platform/admin/hash-password.mjs"`.
- **`.env`**: `ADMIN_PASSWORD_HASH` and `ADMIN_SESSION_SECRET` (both from `npm run admin:hash`, shared password only; the secret is 32 characters at least), `GITHUB_TOKEN` (fine-grained, on the app's repository alone: Contents read-only for updates, or Contents read and write for an admin that also saves to the repository, as the knowledge base's does), and `GITHUB_REPO` only to read another repository than `platform.config.mjs` names. The first two are what signing in needs; the GitHub ones are for updating alone.
- **The stylesheet** already has `@source '../platform'`, which covers the admin's classes.
- **robots.txt** never names `/admin`, and the sitemap leaves it out.

## Building an admin page

Every admin page is put together from the kit's components, so it looks like every other app's and needs no CSS of its own. A page can import them from `@/platform/admin/ui`, which re-exports all of them. That index is convenient and costs first-load script: Next lists every client component a barrel re-exports, and every client part its server components (Table, RowDrawer, EditorLayout, DiffView, JobPanel, LogList) import, in the client manifest of each page that imports it, even for server-only use. Measured on the test app, a page that imports only `InlineAlert`, `Page` and `PageHeader` from the index loads 844.6 kB of first-load JavaScript, and 645.4 kB when it imports the same three from their own modules (`@/platform/admin/ui/inline-alert`, `/page`, `/page-header`). So a page that needs little imports from the modules, and a page that uses a Table or a form already pays for them either way. The paths below are stable. A client component of the app's own takes the parts a browser can run from `@/platform/admin/ui/client`, so nothing of the server's reaches its bundle.

| Component | Path under `@/platform/admin/ui` |
|---|---|
| `Form`, `SubmitButton` | `form/form` |
| `Field`, `SettingNotes` | `form/field` |
| `useFieldControl`, `useFormApi`, `useFormValue` | `form/context` |
| `TextInput`, `Textarea`, `Select`, `Combobox` | `form/text-input`, `form/textarea`, `form/select`, `form/combobox` |
| `Switch`, `AutoSwitch` | `form/switch`, `form/auto-switch` |
| `Checkbox`, `CheckboxGroup`, `RadioGroup` | `form/checkbox`, `form/radio-group` |
| `SecretField`, `SecretReveal`, `StepUpDialog` | `form/secret-field`, `form/secret-reveal`, `form/step-up-dialog` |
| `KeyValueEditor`, `ListEditor`, `ShowWhen` | `form/key-value-editor`, `form/show-when` |
| `TestButton`, `TestResult`, `TestScope` | `form/test-button` |
| `InlineResult`, `InlineResultSlot` | `inline-result` |
| `ActionButton`, `ConfirmDialog`, `useActionRunner` | `action/action-button`, `action/confirm-dialog`, `action/runner` |
| `Dialog`, `Drawer`, `Toaster`, `toast`, `Kbd` | `dialog`, `toast`, `kbd` |
| `Tabs`, `WrapToggle`, `DiffResolve`, `EditorFrame`, `EditorSaveBadge`, `useEditor`, `useLivePreview` | `data/tabs`, `data/log-tools`, `data/diff-resolve`, `data/editor-frame` |
| `IssueList`, `errorCount` | `issue-list`, `issue-count` |
| `FileDrop` | `form/file-drop` |
| `ReviewQueue` | `review-queue` |
| `useUnsavedDraft`, `UnsavedDraftOffer` | `data/unsaved-draft` (its helpers: `data/unsaved`) |
| `useAdminText`, `useAdminAppText` | `../components/admin-text` |

The rest are in the module named like them: `page` (`Page`), `page-header`, `section`, `card`, `stat`, `inline-alert` (`InlineAlert`, `Banner`), `badge`, `button`, `menu`, `disclosure`, `data/table`, `data/pagination`, `data/tab-nav`, `data/row-drawer`, `data/editor-layout`, `data/diff-view`, `data/job-panel`, `data/log-list`, `settings/settings-layout`, and so on.

```tsx
import { getTranslations } from 'next-intl/server'
import { admin } from '@/platform/admin/app'
import { Button, Page, PageHeader, Section, DescriptionList } from '@/platform/admin/ui'

export const generateMetadata = admin.titled('Monitors')

export default async function Monitors() {
  await admin.signedInPage()
  const t = await getTranslations({ locale: await admin.contentLocale(), namespace: 'admin.monitors' })
  return (
    <Page>
      <PageHeader title={t('title')} description={t('intro')} actions={<Button variant="primary" icon="plus" href="/admin/monitors/new">{t('add')}</Button>} />
      <Section title={t('details')}>
        <DescriptionList items={[{ term: t('host'), value: 'api.wslatl.com', mono: true, copy: 'api.wslatl.com' }]} />
      </Section>
    </Page>
  )
}
```

| Part | What it is |
| --- | --- |
| `Page` | The page container: `width` is `narrow` (720px), `default` (1200px) or `full`, left-aligned one gutter from the sidebar, with 32px between its parts (24px on a phone). It is a container named `page`, which everything inside answers to, and it carries the page's language (below). `messages` names the app's admin namespaces its client islands read. |
| `PageHeader` | The h1 (`titleKind="page"`, the serif, for a page's name; `"data"`, Geist and never hyphenated, for a record's own title such as a host), a description, the breadcrumb trail on detail pages, a status, a meta line, at most one primary action and two others, and tabs. |
| `Section` | A titled region of a page, on a card unless `variant="plain"`: description, status, actions, a footer, `tone="danger"` for the danger zone, `flush` for a table that reaches its edges. |
| `Card` | The one surface for grouping. With `href` and `title`, the title is its one link and the whole card leads there. |
| `Stat`, `StatGrid` | A live number with its label, unit, status in words, change, trend and the list behind it; `null` is "No data", never 0. Up to four in a row, in as many columns as there are tiles. |
| `DescriptionList` | Facts as terms and values, with "Not set" for a value that is not there, mono values and Copy. |
| `Button`, `IconButton` | Six looks (`primary`, `secondary`, `ghost`, `danger`, `danger-secondary`, `link`), three sizes, an icon by name, `pending` with its `pendingLabel`, and `disabledReason`, which keeps the button focusable and shows the reason beside it. An IconButton's label is its name and its tooltip. |
| `Badge`, `CountBadge`, `StatusBadge` | A word in full corners; a count whose number screen readers hear as a sentence; a state from the app's own set, with its icon, word and tone. |
| `InlineAlert`, `Banner` | A message in its tone, its title in the tone's colour, announced only when it appears after an action (`live`). Dismissible when nothing is wrong. |
| `EmptyState` | What a list shows when it has nothing to show: no data yet, no results with the filters in use and Clear filters, an error with its own words, done. |
| `Skeleton`, `LoadingRegion`, `PageSkeleton` | Grey stand-ins at the real sizes, shown after 300ms, and the sentence that says what is loading. |
| `RelativeTime` | A time in the page's language and US Central, labelled CT: "3 hours ago" with the exact time on hover and focus and in words for screen readers, or `short` and `long` for records; `live` keeps it true while the page is open. |
| `type`, `space`, `Icon`, `uiIcons` | The type and spacing scales as class strings, and the icons by name. |

Components take icon names from the kit's list (`IconName`), never a component, and words as props, in the page's language. An app passes `className` for layout only. No `style` anywhere: the admin's policy blocks it.

### Forms

Every field an admin page asks for sits in a `Form`, which posts JSON to one of the app's routes under `/admin/api`, made with `admin.signedInPost`. The form reads its values from its own controls, so a server page writes plain elements and nothing registers:

```tsx
import { SettingsLayout, SettingsSection } from '@/platform/admin/ui'
import { Field } from '@/platform/admin/ui/form/field'
import { Form } from '@/platform/admin/ui/form/form'
import { SecretField } from '@/platform/admin/ui/form/secret-field'
import { Switch } from '@/platform/admin/ui/form/switch'
import { TextInput } from '@/platform/admin/ui/form/text-input'

<SettingsLayout sections={[{ id: 'smtp', title: t('smtp.title') }]}>
  <Form action="/admin/api/settings/email" saveBar initialValues={{ 'email.enabled': true, 'smtp.host': 'mail.wslatl.com' }} version={revision}>
    <SettingsSection id="smtp" title={t('smtp.title')} description={t('smtp.about')} test={{ route: '/admin/api/settings/test/smtp', label: t('smtp.test') }}>
      <Switch name="email.enabled" label={t('enabled')} defaultChecked />
      <Field name="smtp.host" label={t('host')} help={t('hostHelp')} source={{ kind: 'env', name: 'SMTP_HOST' }} applies="now">
        <TextInput mono defaultValue="mail.wslatl.com" />
      </Field>
      <SecretField name="smtp.password" label={t('password')} stepUp state={{ set: true, source: 'stored', changedAt, changedBy }} />
    </SettingsSection>
  </Form>
</SettingsLayout>
```

| Part | What it is |
| --- | --- |
| `Form` | One JSON POST of `{ values, version?, stepUp? }` to its `action`. It counts unsaved changes against `initialValues`, checks a field when it is left after a change and every field on Save (the kit's words, in the page's language), shows the ErrorSummary and moves focus to it, saves with Ctrl or Cmd + S, and keeps what was typed whatever happens. `saveBar` adds the sticky bar (the count, Discard, Save changes) and the leave guard; without it, `submitLabel` is the primary button at its end, or a `SubmitButton` sits anywhere inside it. |
| `Field` | A label, help, an error and one control, tied together: the control puts the field's id, name, `aria-describedby` (help, error, unit, then the lines under it), `aria-invalid` and `required` on the input itself. Required unless `optional` or it has a `defaultNote`. For settings: `source` (the default, `.env`, the panel, Compose, a secret file, or saved here and by whom), `applies` (at once, the next update, the next build, or the restart sentence for how this app restarts), `tighten`, `locked` with its reason, which makes the control read-only and keeps it out of what the form sends, and `stepUp`, which asks for the password before a change to it is saved (an address a key is sent to, a value the updater reads). An app's own control joins a Field through `useFieldControl()`. |
| `TextInput`, `Textarea`, `Select` | The one-line field (`numeric`, `prefix`, `suffix`, `mono`, `width`, `counter`), the several-line one that grows from `rows` to `maxRows`, and the native select with its groups. `maxLength` is checked by the form and counted, never cut short. |
| `Switch`, `AutoSwitch` | A native checkbox with the switch role, with its `description`, why it is in this state (`stateReason`, one sentence from the app's messages) and why it cannot be turned (`disabledReason`). `AutoSwitch` saves itself outside a form, with `askReason` asks why first, and with `stepUp` asks for the password before it posts. A `Switch`, `CheckboxGroup`, `RadioGroup` and the list editors take `stepUp` as a Field does. |
| `Checkbox`, `CheckboxGroup`, `RadioGroup` | Native boxes and radio buttons. A `CheckboxGroup` sends `{ values }`, and with `withDefault` `{ values, default }`, a Default radio on each ticked row. A `RadioGroup` option that cannot be chosen keeps its place, with its `disabledReason`. |
| `Combobox` | A searchable choice from a long list, one or `multiple`: every word typed must start a word of a label or its `keywords`, without regard to case or accents, at most 100 shown at once, in `groups`. Before its script runs it is the server's own native select. `searchRoute` looks it up on the server instead. Outside a Form, `onValueChange(chosen)` gets the list of values chosen after each change (one at most without `multiple`, none once cleared), the field follows `value` when the page changes it, and it says itself when the text is not an option; without it, `value` is only where the field starts. Many values send `{ values, default? }`, as a CheckboxGroup does. |
| `DateTimeField` | A date and time, or a date alone with `dateOnly`: the browser's own picker with the admin's zone beside it (CT), and the moment written out under it in the admin's language, so what is typed is never in doubt. `value` and what the form sends are one plain ISO value: `2026-12-08T20:30:00.000Z` for a moment, `2026-12-08` for a day, an empty text while nothing is chosen. A time the spring clock skips reads as the hour after the gap, a repeated autumn time as its first turn. Takes `min` and `max` in the same form. |
| `SecretField` | A secret is never sent to the browser: the page hands its state (not set, saved here and by whom, in `.env` or the panel, cleared, or off and why), and the form sends nothing to keep it, `{ "set": "..." }` or `{ "clear": true }`. `stepUp` asks for the password before the save; `generate` has the server make one and show it once; `bound` says where the key may go. |
| `SecretReveal` | A secret a route made, shown once: each value in full with Copy, Copy all, and no way out until "I've saved it somewhere safe" is ticked. |
| `CopyField`, `Code` | A value to copy in a well, and inline code in its chip, with a 24px Copy when `copy` is set. |
| `KeyValueEditor`, `ListEditor` | Rows of names and values, or of single values, with Add and Remove, each input named for its row, and a name that is already in an earlier row marked on the later one. |
| `TestButton`, `SettingsSection` | A test in the header of the section it tests, posting `{ uses, values }` (the section's values, saved or not) to the app's test route, which answers `{ ok: true, result }`, or `{ ok: false, error, detail }` (a 200 when the test ran and what it reached said no); the result stays under the header until the next test. `SettingsSection` puts the two in place. |
| `SettingsLayout`, `ShowWhen` | A settings page's 720px column, with "On this page" beside it from a 960px page with more than three sections; and fields that show only while another field holds a value, which keep their values and are not checked while hidden. |
| `SettingsUnit` | Names that only work together, such as a relay's host, user and password: one fieldset with one line for where all of it comes from (`.env`, or saved here since a date, or in warning, fell back to `.env` because something saved could not be used). Its fields take `source={{ kind: 'unit', unit }}` and show no line of their own. Rendered on the server. |
| `StepUpDialog`, `InlineResult` | The password asked again, worded for how the app signs in, and the one line that says how an action went, beside its control. |

**What a form's route answers.** 200 `{ ok: true, values?, message?, appliesLater?, notice?, version? }`: saved, the server's `values` become the form's own, "Saved" shows for 2 seconds, and `appliesLater` stays under the form until the next save. 422 `{ errors: { [name]: message }, together?: [{ fields, message }] }`: each field marked, a `together` error on every field it names and listed once. 428 `{ stepUp: { reasons, wrong? } }`: the password, asked (again); the form sends the same values with `stepUp: { password }`, which the route checks with the same limits as signing in, and never keeps or logs. 202 `{ verify: { sentTo, expiresAt, route } }`: a code went out through a new login, and the form posts `{ code }` to `route` once it is typed. 409 `{ conflict: true }`: someone saved first. 401: the session ran out. Any other status: its `error`, or the status itself. The route checks everything again: the form's checks are a convenience, never a permission.

**A route that makes a secret** answers with `revealAnswer({ title, items, note? })` from `@/platform/admin/server`: the one answer that ever holds the clear value, with `Cache-Control: no-store`, which the island that posted opens in SecretReveal. Keep the value out of the page's own render, a toast, a flash, the address and the log. **A test route** never echoes a value it used, and runs anything the remote said back (an SMTP transcript, an error body) through `redactSecrets(text, secrets)` before it goes into its `detail` or the log: it takes each secret out in clear, URL-encoded and in base64, and any base64 word that holds one, as AUTH PLAIN and Basic credentials do.

**The leave guard** asks before unsaved changes are lost: the browser's own question for a reload, a closed tab or an address typed in, and the kit's for a link inside the app. The browser's Back button cannot be held inside the app.

The words of these parts are the kit's, `admin.ui.*` in all five languages, and follow the page's language. How the app restarts and how its people sign in come from the admin's layout, so a restart sentence and the password's question are right without a page passing them.

### Lists, details and long work

A list's state lives in its address, so a filtered view survives a reload, can be shared and comes back with Back. The page reads it once and hands it to the Table:

```tsx
import { Button, StatusBadge, Table, readListParams, type Column } from '@/platform/admin/ui'

export default async function Monitors({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await admin.signedInPage()
  const filters = [{ key: 'status', label: t('status'), type: 'select', options: [{ value: 'down', label: t('down') }] }] as const
  const list = readListParams(await searchParams, { path: '/admin/monitors', sorts: ['name', 'uptime'], sort: { key: 'name' }, filters: [...filters] })
  const { rows, total } = await monitors(list) // filtered, sorted and paged where the data is
  return (
    <Table
      id="monitors"
      caption={t('title')}
      columns={columns}
      rows={rows}
      rowKey={(row) => row.id}
      rowLabel={(row) => row.name}
      rowHref={(row) => `/admin/monitors/${row.id}`}
      rowActions={(row) => [{ kind: 'post', label: t('pause'), route: '/admin/api/monitors/pause', body: { id: row.id }, done: { refresh: true } }]}
      list={list}
      total={total}
      noun={(count) => t('count', { count })}
      toolbar={{ search: { label: t('search') }, filters: [...filters] }}
      selection={{ bulk: [{ label: t('pause'), route: '/admin/api/monitors/pause' }] }}
      pagination="pages"
      empty={{ noData: { title: t('empty'), action: <Button variant="primary" href="/admin/monitors/new">{t('add')}</Button> } }}
    />
  )
}
```

| Part | What it is |
| --- | --- |
| `readListParams`, `listHref` | The list's state from the address, checked: `q`, `sort` and `dir` from the sorts it names, `page` from 1, `size` from its sizes (25, 50, 100), each filter's own key with only the values it allows, `from` and `to` for a date range, `cursor` for a log, `open` for a row in a drawer, and the parameters it `keep`s. `listHref(list, changes)` builds a link to the same list with some of it changed; a new search, filter, sort or size goes back to page 1, and any change but `open` closes a drawer. Defaults stay out of the address. |
| `Table` | Every list, in one card: the toolbar (a search box, filters as compact selects, a popover of checkboxes, a Combobox, a yes or no, a date range in CT with three presets, the count, two actions at most, Columns), the active filters as chips with Clear all, the table, and Pagination. Sortable headers are links with `aria-sort` on the sorted one; the key column is a row header whose link covers the row (`rowHref`, or `rowDrawer` for `?open=`). Empty cells say "None" or the column's `empty` word. `groups` draws rows under headings with their counts. `rowActions` are a Menu, or with `rowActionsAs="buttons"` the first two as labelled buttons from a 960px table. `selection` adds the row checkboxes and the bulk bar, which posts `{ ids }`, or `{ matching: { q, filters } }` once every row that matches is chosen; its confirm's words may hold `{count}` (pass the app's raw message, `t.raw(...)`), and a danger one asks for the count to be typed from 10 rows. No data yet: the EmptyState in place of everything. Nothing matches: the toolbar stays, with Clear filters. `error`: the toolbar stays, with Try again, never "No results". `hideable` columns are remembered per browser (the `__Secure-admin_view` cookie, read on the server). Under a 640px table each row is a card, by CSS, from the same DOM: a column's `card` says where it goes (`title`, `subtitle`, `badge`, `meta`), and `card: 'none'` leaves it out of the card while the wide table keeps it; a row with one action draws it as a labelled button on a line of its own under the title. The table's selection, bulk bar, Columns menu, row expander, row menu, posting buttons and Checkbox and Combobox filters are separate pieces of the browser's code, fetched where a table uses them: a plain read-only list loads none of them (test-app/bundle-check.mjs holds it to that). `filtering="client"` with `values` sends every row (at most 1,000; past that the server filters and logs why) and filters, sorts and pages them in the browser on every key, the address written with `replaceState`. |
| `Pagination` | "Showing 51 to 100 of 128", Previous, the pages, Next and Rows per page; "Page 2 of 3" on a narrow list; `cursor` gives Newer and Older. Every control is a link that keeps the rest of the list. |
| `Menu`, `ActionButton`, `ConfirmDialog` | Descriptors, never functions: a `link` or a `post` to an `/admin/api/` route, with its `confirm` (`typeToConfirm`, `impact`), `reason`, `stepUp` and `done` (`toast`, `result`, `refresh`, `redirect` inside the admin). A route answers `{ ok: true, toast?, result?, redirect?, reveal? }`; 428 asks for the password and sends the same post again; anything else is said where the action was, inside its dialog while one is open, never in a toast. An action that cannot run keeps its place with its `disabledReason`. |
| `Dialog`, `Drawer`, `RowDrawer` | A native modal dialog, the first layer: a confirm, the password, a secret shown once or a reason may open over it, and nothing else. A click on the backdrop does nothing while a Form inside it has unsaved changes, and Escape or Close ask "Discard your changes?". `RowDrawer` is a row's details at the list's address plus `?open=<key>`: put it first in the page with the row's details fetched on the server; it reopens on a reload, closes with Back, moves to the neighbours in the list's order with the app's own words ("Previous message"), and is a plain section at the top of the page without script. |
| `Toaster`, `toast()` | A short confirmation of something that finished out of view. The shell holds the Toaster, so a toast raised before a move shows on the next page. Never for an error. |
| `Tabs`, `TabNav` | Tabs inside a page keep every panel mounted, so what was typed survives a switch; a tab whose panel holds a field the Form marks wrong shows the count, and a link to that field chooses its tab first. `TabNav` is links between pages, for a PageHeader's `tabs`. |
| `Timeline`, `Steps`, `LogList`, `JobPanel` | Records in time with their full time in CT and who did it; a job's steps, the running one `aria-current="step"`; a log's well with Wrap lines, Copy log and a level filter (`lang="en"` for English-only lines); and long work whose state the page reads from the server, so a reload shows the same job: `JobPanel` polls `pollRoute` (`GET ?id=` answering `{ job }`) every 2 seconds while it runs. |
| `DiffView`, `ChangeList` | What changes, worked out on the server (`diffLines`, `diffWords`), unified or side by side from a 960px container, unchanged runs folded; past 2,000 changed lines "Too large to show here." with `moreHref`. `mode="resolve"` asks Keep mine, Take theirs or Keep both for each change, then "Use this text" puts the merged text in the field named `into` of the Form around it. |
| `IssueList` | The checks of a long text: `issues` of `{ level: 'error' \| 'warning', message, line?, helpHref? }`, errors first ("Problem"), then warnings, each in the order given. `Go to` shows only for an issue with a `line`, and only when `onGoTo` is given. `busy` keeps the last list, dimmed, with a spinner; empty and idle says "Passes every check" in the success tone. One `helpHref` for the list, a per-rule one optional, both in a new tab. The one status line holds the counts only, so a screen reader hears the counts change and not every message. `errorCount(issues)` is the same count for a save bar, so the bar and the list never disagree. It works outside a Form. |
| `FileDrop` | One file in a dashed box that is also a click and keyboard target for a hidden file input. `accept` (`.md,.mdx` or an array) and `maxBytes` are checked in the browser first (type, empty, size); the file is read as text and handed to `onFile({ name, text })`. `refused={{ name, reason }}` shows the server's refusal in place with the file name. `disabled` while a save runs. On a touch screen it is a plain "Choose a file" button, never a drag target only; a file dropped outside the box is caught so the browser does not leave the page. It works outside a Form. |
| `ReviewQueue` | Images approved one at a time: `items` of `{ title, pageUrl, imageUrl, thumbnailUrl, host, width?, height? }` (leave the size out when it is not known) and `onApprove(item, { alt })`, an async callback answering `{ ok: true, message? }` or `{ ok: false, reason }`. The thumbnail is a plain `img` from a `data:` URL only (the admin's CSP is `img-src 'self' data:`); anything else shows "No preview". Source page and full image open in a new tab with `rel="noopener noreferrer"` (http and https only). Approve stays inactive until the alt text is 3 to 140 characters and "We may use this image" is ticked, is pending while its callback runs (one at a time), then the item shows "Approved" or the server's reason. Skip hides the item here and sends nothing. No height of its own, so it scrolls inside a Drawer. |
| `useUnsavedDraft`, `UnsavedDraftOffer` | Unsaved text kept in this browser (text fields only, never a secret), offered back on return. `useUnsavedDraft({ opened, text, baseText, sha, onRestore, meta?, prefix? })` keeps the text 500 ms after typing stops (and when the page is put away), under its path or, for a new text, under a key of its own (beside it while an older text is on offer), and returns `{ offer, restore, discard, resolve, saved }`. `baseText` is the text the editor opened with (the server's text, or the template of a new one): text equal to it is never kept, so an untouched editor cannot bury a real draft, a kept text equal to it is forgotten rather than offered, and nothing is kept before the lookup for an offer has run. `meta` is the current `{ category, slug, locale }` of a new text (`opened` only makes the key); it is kept with the text and `onRestore(text, kept)` hands it back. An app moving from keys of its own passes its old `prefix` so earlier kept text is still offered (the knowledge base: `'kb-admin-unsaved:'`). Restore onto the version the text was typed on puts it back; when the server's `sha` differs it opens the DiffResolve step instead, so kept text never silently replaces a newer version. What was typed while the offer waited is never written over: after Restore it is offered on the next visit. Discard is an Undo toast that brings the text back whatever was typed since. Call `saved({ path, sha, latest })` when a save answers. Storage that is blocked never throws. The pure helpers (`unsavedKey`, `keptToOffer`, `freeKey`, `needsResolve` and the rest) are exported and tested. |
| `EditorLayout` | A long text beside its live preview, inside the Form that saves it, in a `Page width="full"`: side by side from 880px with a separator remembered per browser, the details column folded to a strip until 1280px and sticky from there, one column with a sticky save bar on a phone. Its save state follows the Form (`EditorSaveBadge` says it in the header). `useLivePreview({ route, fields })` in the app's own preview island posts the named fields after 700ms of stillness and hands back the route's JSON, never HTML. |
| `Disclosure`, `Kbd` | A native details and summary; a shortcut, said in words for screen readers. |

**A click shows something at once.** Each folder under `app/admin/(signed-in)/` that holds a `page.tsx` also holds a one-line `loading.tsx` with the skeleton that matches it: `export { ListLoading as default } from '@/platform/admin/pages/loading'`. The kit has `OverviewLoading`, `ListLoading`, `DetailLoading`, `SettingsLoading`, `EditorLoading` and `PageLoading`, and `(signed-in)/loading.tsx` with `PageLoading` catches any folder that has none. Each draws the next page's real heading at once, the label of the sidebar row being opened, and the outlines of its parts. A folder's own `layout.tsx` under `(signed-in)` never awaits the request outside a `Suspense`, or its skeleton never shows.

**The page's language.** The frame (the sidebar, the phone bar) is always in the admin's language. A page is in it too when it is one of the kit's own, or when the app's admin words are written in it (`admin.languages`, `platform/i18n/README.md`); otherwise it is in English, with `lang="en"`, under one line in the admin's language that says so. Every kit word and format inside a `Page` follows the page's language: `admin.contentLocale()` gives it to the app's own `getTranslations`. Nothing inside one page is ever mixed, and `lang` never claims a language the text is not in. Every page calls `admin.signedInPage()` first, which is what tells the kit's components the admin's language.

**A page that needs settings of its own.** An app whose pages need more than signing in, as the knowledge base's need its GitHub settings, names those parts once, as features, and each page that needs one asks first:

```ts
export const admin = createAdmin({
  config,
  auth,
  features: {
    github: {
      label: 'features.github.label', // a key in messages/admin/<locale>.json: "Guides are read and saved through GitHub."
      check: ({ env, locale }) => githubProblems(env, locale), // one sentence per setting, by name, never a value
      help: '/admin/help/settings#github',
    },
  },
})

// first thing in a page that needs it
const { featureOff } = await admin.signedInPage()
const off = await featureOff('github')
if (off) return off
```

While the check names a problem, the page returns the NeedsSettings panel, inside the shell: the page's title, which settings are missing or wrong, each by name in a code chip, and the fix in the words for how this app restarts (`admin.settings.restartHow`: `"panel"` or `"compose"`), with the app's Help topic. Never a value. A check that throws keeps the page closed, and the log says why. Anyone not signed in still gets the sign-in page, and the plain 404 while the admin is off. The app's JSON routes for the feature keep answering 404 themselves; Help never needs a feature.

## The admin's language

The admin is in five languages, and its addresses never change for it: `/admin`, never `/es/admin`. Its language comes from, in this order:

1. the signed-in account's own language, for an app whose check returns `locale` on the user (above; the shared password has none);
2. the admin's language cookie;
3. English.

A value that is not one of the five codes, exactly as written, counts as none, and the next one decides.

- **The cookie** is `__Secure-admin_locale`, set by `/admin/api/language` (a POST of `{ "locale": "es" }`, as JSON from a page on the same site, like every admin POST, and answering 404 while the admin is off). It holds the code and nothing else: `Path=/admin`, so the public site never sees it and its pages stay the same for everyone; `HttpOnly`, as only the server reads it; `Secure`, which the `__Secure-` name makes the browser insist on, so a page over plain HTTP can never plant one; `SameSite=Lax` rather than Strict, because it grants nothing, and with Strict a link to the admin from an email would open its first page, the sign-in card included, in English; and a year. The route is in `adminPostRoutes`, so `secureRequest` lets its POST through. A language the visitor names in a request header (`X-NEXT-INTL-LOCALE`) never reaches an admin page or route: `secureRequest` drops it.
- **The menus.** The admin's header has a language menu between View site and Sign out, and the sign-in card has the five in a row under the form. Each language is named in itself. They need the page's script, as signing in does.
- **What follows it:** every word the kit's admin shows, its pages, the sign-in card, the Updates page, the 404 and the crash page, the tab titles, the answers of its routes (in the account's language for someone signed in, the cookie's otherwise), and the page's `<html lang>`. The app's own pages get the same language from `admin.signedInPage()`, `signedInRoute` and `signedInPost` (their `locale`), or `admin.locale()` anywhere in a page.
- **What stays English:** the server log, which is the owner's, and the updater's own log and last message, which the supervisor writes as it always has. On a page in another language they are marked `lang="en"`.
- **The words** are the `admin` part of `platform/i18n/messages/<locale>.json`, read by the admin's own translator. The admin's client components get them from the admin's own provider, which its layouts put around every page: no app provider is needed for the kit's parts, and no public page ever carries them.

## For an app's own admin pages and routes

- **Tab title**, for a page: `export const generateMetadata = admin.titled('Guides')`, the same call the kit's own pages use, or `admin.titled({ en: 'Guides', es: 'Guías', fr: 'Guides', de: 'Anleitungen', pt: 'Guias' })` for the name in each language. It is the whole title, "Guides | WSLATL Guides admin", in the admin's language. While the admin is off it is a 404, so no tab ever says what a page would have been. For a page that sets its title after the browser has built it (a 404 page, say), put `<TabTitle title="Page not found" />` in it: `import { TabTitle } from '@/platform/admin/components/tab-title'`, a client component that sets `document.title`.
- **The plain 404**, for a route: `import { bare } from '@/platform/admin/server'`, then `return bare(404)`. No body, with the admin's `Cache-Control: no-store` and `X-Robots-Tag: noindex, nofollow`; a second argument adds headers, such as `bare(405, { Allow: 'POST' })`. It is the answer the kit's own routes give while the admin is off. A route that calls `admin.signedInRoute` or `admin.signedInPost` first already gets it; `bare` is for a check the app makes itself.

## `admin.css`, the colours and the theme

The admin has no colours of its own. It reads the kit's tokens (`styles/tokens.css`: `--background`, `--card`, `--border`, `--link` and so on), in dark and in light, the same values as every public page; dark's are the ones the admin UI spec measured. The theme follows the system setting until the sidebar's Theme row is used, which remembers the choice in this browser. The admin's layout puts the theme script in the head with the request's nonce, so a saved choice shows from the first paint and the admin's policy stays as strict as it was (`platform/theme`, and the look's section in `../components/README.md`). Page titles stay in the serif italic in both themes. The content area is the plain page colour, with no light or grid behind it, and cards are the kit's `.card`. An app's own CSS that reads `var(--muted)` gets the kit's value, as it does on every page.

## The sidebar

Every signed-in page sits beside a sidebar on a desktop; on a phone it folds behind a Menu button (a native popover, closed by Escape, a tap outside or a link). At the top are the app's mark and name. Under the pages, kept apart from them: Updates (unless the app lists it), View site, the language menu, Sign out and the app's version.

`admin.nav` takes pages and groups, in order. A flat list of `{ href, label }` still works, each page ungrouped.

```js
nav: [
  { href: '/admin', label: 'Overview', icon: 'layout-dashboard', exact: true },
  { group: { en: 'Monitoring', es: 'Supervisión', fr: 'Supervision', de: 'Überwachung', pt: 'Monitoramento' },
    items: [{ href: '/admin/monitors', label: 'Monitors', icon: 'activity' }, { href: '/admin/docker', label: 'Docker', icon: 'container' }] },
  { group: 'System', items: [{ href: '/admin/settings', label: 'Settings', icon: 'settings' }] },
]
```

- A group's `group` heading is optional. Pages may sit above, between or after groups.
- Labels and headings are a string, or all five languages.
- `icon` is a lucide name from the kit's list: layout-dashboard, file-text, sparkles, download, rocket, life-buoy, activity, server, triangle-alert, container, mail, users, settings, scroll-text, key-round, at-sign, tags, filter, list, user-search, shield. An unknown name stops the config from loading and is named.
- The most specific page lights (`aria-current="page"`): `/admin/updates/publish` lights Publish, not Updates; `/admin/guides/edit` lights Guides. `exact: true` lights a page on its own address only; `/admin` is exact unless it says `exact: false`.

### Per request: `navFor`

```ts
export const admin = createAdmin({
  config,
  auth,
  version: 'v1.4.2', // or () => string | null | Promise<string | null>
  navFor: async ({ user, env }) => [ /* same shapes as admin.nav */
    { group: 'Monitoring', items: [
      { href: '/admin/incidents', label: 'Incidents', badge: await openIncidents() },
      ...(env.DOCKER_SOCKET ? [{ href: '/admin/docker', label: 'Docker' }] : []),
    ] },
  ],
})
```

`navFor({ user, env })` returns the nav for this request and defaults to `admin.nav`. A page left out is hidden. `badge` (a whole number; 0 shows nothing, over 99 shows 99+) is read aloud as "N items need attention" in the admin's language. It runs on every page, so keep it quick. If it throws or returns something invalid, the admin logs why and shows `admin.nav`. `version` is the small text at the foot of the sidebar.

## `admin` in platform.config.mjs

| Setting | What it does |
| --- | --- |
| `auth` | `"password"`, `"access"` or `"custom"`, as above. |
| `nav` | The admin's own pages in the sidebar, flat or in groups (below). Left out, the sidebar lists none, as on the main website. |
| `wide` | `true` for pages the whole content area wide unless a page chooses its own width with `<Page width>`, for an admin with tables. |
| `languages` | The languages the app's own admin words (`messages/admin/<locale>.json`) are complete in, English always among them. All five unless set. |
| `settings` | How the app's server runs: `{ restartHow: 'panel' }` (the default, stopped and started in the hosting panel) or `'compose'` (restarted with `docker compose up -d`), which words the fixes the admin gives. |
| `signInText` | The line on the sign-in card. "Sign in to update the site.", in the admin's language, unless set. |
| `updateLinks` | The app's own admin pages that belong next to updates, as `[{ href: '/admin/updates/publish', label: 'Publish a release' }]`. Shown as a row of links under the Updates heading, also while updates are off. At most 5; each `href` an address in the admin (`/admin` or a path under it, no query), each `label` plain text of 40 characters at most, no angle brackets or control characters, and no address twice. While no release is published, the page says "Publish one from" the first link "or on GitHub" instead of pointing to GitHub alone. A setting that breaks these rules stops `platform.config.mjs` from loading, with the reason. |

Every label here, and `signInText`, is one string for every language, as in kit v0.1, or the words in each of the five: `{ en: 'Guides', es: 'Guías', fr: 'Guides', de: 'Anleitungen', pt: 'Guias' }`. Given by language, it must have all five, each passing the rule above, or `platform.config.mjs` does not load.

## What it keeps to

- **Off until signing in is set up.** Every admin page and route answers 404, and every page's title with it, until what signing in needs is there and well formed: on the shared password, `ADMIN_PASSWORD_HASH` made by `npm run admin:hash` and an `ADMIN_SESSION_SECRET` of 32 characters at least; on an app's own accounts, whatever its `problems()` names. The settings are checked as the server starts (`instrumentation.ts`) and on every request, and the reasons go to the server log once, each naming the setting and never its value.
- **Updates off, the rest on.** The GitHub settings matter for updating alone: a token, `GITHUB_REPO` as owner/name the way GitHub allows them, and an https `GITHUB_API_URL` with nothing after the host but a path, the same rule as the supervisor's. While one is missing or broken (a token run out, say, during an outage), every other admin page and route works as usual. The Updates page says updates are off and why, shows what is installed, offers nothing and asks GitHub nothing, and the update and adopt-updater routes answer 503 with the same reasons and do nothing, to whoever is signed in; anyone else gets the usual 401. It is logged once, as "updates are off".
- **The sign-in lockout.** 5 attempts per address and 30 from everyone every 15 minutes, in a sliding window. Counted before the password is checked, and keyed on `CF-Connecting-IP` alone: `X-Forwarded-For` is never read. An IPv6 address counts by its /64, and every request without a Cloudflare address shares one count. At most 2 password checks run at once. The owner's own sign-in never uses up the count.
- **A known browser gets in through a flood of guesses.** Anyone can fill the 30 by guessing from many addresses, so every sign-in sets a device cookie, `admin_device`, after OWASP's device cookies. A sign-in from a browser carrying one the site signed skips both limits above and has its own instead, 5 every 15 minutes, so a stolen one still cannot guess fast. A cookie that was changed, made up, signed with other settings, or is more than 180 days old counts as none. Every device cookie a sign-in carries is tried, up to 64, not only the first: the name has no `__Host-` prefix, so another host under the same domain can set some of its own that the browser sends here too, on longer paths, which it sends first, and they would otherwise hide the owner's. For each domain it shares with the app (the registrable one for a host beside the app, and every one from the app's own host up for a host below it), it can set one on each of the six paths that cover the sign-in, once Partitioned and once not, and up to 10 of those 12 go ahead of the owner's: 64 is past what five such domains could put in front. Its key is derived from `ADMIN_SESSION_SECRET` and the password hash, apart from the session's key, so changing either ends every browser's standing. It is HttpOnly, Secure, SameSite=Strict, only on `/admin`, set fresh at every sign-in for 180 days, kept on sign-out, and opens nothing by itself. Its name, shape and key are the main website's own, so a browser that site knows stays known when it moves onto the kit, as long as both make the id the same way: 4 bytes of the time it was made, in seconds, then 12 random bytes.
- **What the device cookie cannot hold against.** Another host under the same registrable domain (`wslatl.com`, for every app of WSLATL's) can still keep the owner out, once someone else runs script or `Set-Cookie` there and the owner's browser loads anything from it: a page, or, while the browser allows third-party cookies, only an image on some other site. Over HTTPS, it can set so many cookies of its own, on any path, that the browser drops older ones to stay under its limit of about 180 for the domain, the owner's `admin_device` and session among them. During a flood the owner is then held to the shared limit with everyone else, and the admin's log shows nothing of how. It can also set cookies on `/admin` too large to send, and every admin page and the sign-in itself are refused for that browser, while the public pages still work: Node answers 431 past 16 KB of headers, its limit, which `next start` keeps. Nothing the kit keeps in a cookie can prevent either, since every host under the domain shares the browser's cookies for it. The owner's part is to keep every host under the domain the owner's own, with no user content, no XSS, no CNAME to a service someone else runs and no DNS record left pointing at something gone, or to give the admin a registrable domain of its own. On wslatl.com that is not so today: billing, the panel, VPS and dedicated hosts run software that takes customers' input. Cloudflare Access in front of `/admin` (below) is the answer that holds, since it takes the flood away, and a dropped cookie then no longer keeps the owner out. After the cookie was dropped there is nothing to clear: sign in from another browser that signed in before, once the flood stops, or once Access is on. After cookies too large to send, clear the browser's cookies for the domain, then sign in.
- **`CF-Connecting-IP` is only as good as the firewall.** Cloudflare sets it on every request it passes on, but anyone who reaches the server directly can write any address there, and dodge the per-address limit. It can be trusted only while the server takes connections from Cloudflare alone, which is the owner's to set (below).
- **Passwords and sessions.** scrypt, compared in constant time. The session is one signed cookie, `__Host-wslatl_admin`: HttpOnly, Secure, SameSite=Strict, `Path=/`, no Domain and Max-Age 7200, so no other site under the same domain can set or replace it. Its value is `<payload>.<signature>`: base64url JSON `{ iat, exp, sid }`, `sid` being 16 random bytes, and HMAC-SHA256 of the payload, keyed by HMAC-SHA256 of the password hash under `ADMIN_SESSION_SECRET`, compared in constant time. It opens nothing when it is over 512 characters, not exactly two parts of base64url, signed in any spelling but the 43 characters the server writes, issued more than 60 seconds ahead, run out, longer-lived than 7200 seconds, or without a session id. Changing the password or the secret signs everyone out. The name, the shape and the key are the main website's own.
- **Signing out ends the session on the server.** The session's id is recorded until it would have run out anyway, in memory and in `ended-sessions.json` in `UPDATER_DIR` (written whole beside its place, then renamed in), and every session check refuses a recorded id. So a copy of the cookie taken before opens nothing after, across a restart too; started without the supervisor, the list lasts as long as the process. Sign-out clears the session cookie and keeps `admin_device`.
- **HTTPS before anything else.** A visitor who reached Cloudflare over plain HTTP (its `CF-Visitor` header says `"scheme":"http"`) gets a 308 to the same path and query on HTTPS, on the host in the app's own `url`, never the request's Host, so the redirect cannot be bent to another site.
- **Its own Content Security Policy.** Every admin page and route gets the admin's policy from the proxy, with a nonce of 128 random bits that is new for every request: no inline script or style without the nonce, no eval, nothing from another site, no frames (`frame-ancestors 'none'`), `base-uri 'none'` and `object-src 'none'`. Next stamps the nonce on its own scripts. The proxy's own answers on an admin address carry the policy without a nonce. So does the admin's address in another case, `/ADMIN` or `/Admin/login`: Next matches the sources in `next.config.mjs` without case, so `outsideAdmin` keeps the app's own policy off it, and its routes match case for case, so no page is there. The proxy answers it with a 404 under the admin's policy, where it used to go out with none. The public pages are built once, the same for everyone, so they cannot carry a nonce, and keep the app's own policy.
- **Every POST** must come from a page on the same site (Origin, and Sec-Fetch-Site when the browser sends it) and be JSON before any cookie is read, and its body must be an object of 4 KB at most (an app's own routes, through `signedInPost`, read the body only once someone is signed in). Origin must be the app's `url` from platform.config.mjs, or the Host the request was sent to, for a local run or a trial; X-Forwarded-Host is never read, since any client can write it. All of this happens only once the admin is on: while it is off, every admin address answers 404 to anything at all, an app's own routes included through `signedInRoute` and `signedInPost`. **Every GET that reads something** (the update status, and an app's own routes through `signedInRoute`) is refused with a 403 when another site's page asked for it.
- **Every page is sent as it is.** The proxy gives each `Cache-Control: private, no-store, no-transform`, which asks Cloudflare not to add its analytics script, and `Referrer-Policy: strict-origin` (`platform/i18n/README.md`, "Private pages", has why, and what it needs from nginx). An address under `/admin/api/` opened as a page gets both too, since one that is no route lands on the 404 page; a route that a page asks keeps its own headers.
- **Every answer from a route** carries `Cache-Control: no-store` and `X-Robots-Tag: noindex, nofollow`. Every page carries a robots meta tag, and next.mjs adds the header.
- **A router state header nobody can read fills no log.** Anyone can send a `Next-Router-State-Tree` header Next cannot read, with `RSC: 1` or to an address ending in `.rsc`, to any page Next renders on request: every admin page, every made-up address, `/_next/` ones included. Next answers 500, with every security header, and logs the error twice with its stack, so a flood of them would bury what the owner reads the log for. The proxy cannot turn them away, since Next takes that header off before the proxy runs and puts it back after, and the proxy never sees `/_next/`. So `quietRouterStateErrors()`, which `register()` calls, drops Next's three errors for such a header from `console.error`, matched word for word, and nothing else. The answer is still Next's 500. The test app's smoke run sends such headers to the built app and reads its log, so a Next that words them otherwise fails there.
- **Nothing public names the admin.** Nothing outside `platform/admin/` imports it, so no public page's script carries any of it.
- **Release notes** are read from their Markdown into React elements, never handed over as HTML, and only https, http and mailto addresses become links.

## The updater's files

The Updates page reads `state.json` in the folder the supervisor names in `UPDATER_DIR`, and asks for an update by writing `request.json` there: `{ "requestedAt": "<ISO time>", "by": "<who asked>" }`. It is written whole beside its place and then linked in under its name, which never happens over a file already there, so the supervisor never reads half a file and many presses at the same moment ask once. Both files keep the format the supervisor has always used. The admin keeps one file of its own there, `ended-sessions.json`: the sessions a sign-out ended, by id, each until it would have run out anyway (the main website's own file and format). "Copy the new updater" copies `scripts/serve.mjs` and everything in `scripts/updater/` from `.updater/releases/<tag>/scripts/` over the uploaded folder's, one copy at a time, keeping the old ones in `.updater/updater-backup/`.

## For the owner

Settings outside the code, for every app's domain and server, as the main website's `SECURITY.md` has them:

- **Cloudflare, Always Use HTTPS: on** (SSL/TLS, Edge Certificates). The proxy sends plain-HTTP visitors to HTTPS as well, but the edge is the right place, and the HSTS preload list needs it.
- **Cloudflare, Minimum TLS Version: TLS 1.2**, on the same page.
- **Cloudflare, SSL/TLS encryption mode: Full (strict).** `npm run serve` answers plain HTTP, so unless something in front of it speaks HTTPS, the password and the session cross the internet unencrypted between Cloudflare and the server. Full (strict) needs a TLS proxy with a Cloudflare Origin CA certificate in front of `npm run serve`, or a Cloudflare Tunnel, which also hides the server's address.
- **Let only Cloudflare reach each server.** At the server's firewall, or the host's, allow connections to the site's port from Cloudflare's address ranges alone (cloudflare.com/ips lists them), and nothing else, or use the Tunnel, which needs no open port. Until then, anyone who finds the server's own address can send any `CF-Connecting-IP` and get around the per-address sign-in limit. The limit everyone shares, and each known browser's own, still hold.
- **Cloudflare Access in front of `/admin`.** Nobody else then reaches the sign-in at all, and nobody can fill the limit everyone shares, so the owner gets in even from a browser whose device cookie another host under the domain made it drop (above).
- **A Cloudflare WAF rule** that blocks every method but GET, HEAD and POST (Security, WAF, Custom rules), which turns `TRACE` and the rest away before they reach the server. Next answers `TRACE` itself, with a bare 500, before the proxy sees it.
- **HSTS preload**, once Always Use HTTPS is on and every subdomain answers HTTPS: submit wslatl.com at hstspreload.org. It is slow to undo, so only once every subdomain is ready.
- **The server's disk** encrypted by the host, and `.env` readable by the server's own user only (`chmod 600 .env`).

The GitHub side, which decides what the updater may install, is under "For the owner" in `updater/README.md`, in the kit's repository.
