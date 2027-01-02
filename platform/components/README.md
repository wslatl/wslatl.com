# components/

The shared look: the pieces every WSLATL app uses, so the four apps read as one. They are the main website's own pieces, moved here. Each takes its text and addresses through props, uses only the token names (`bg-card`, `text-muted-foreground`, `text-link`, `border-border`), and imports only from inside the kit. Never edit them in an app.

## Wiring an app up

1. **Styles.** In the app's main stylesheet, after Tailwind, with the kit's copy beside it as `platform/`:

   ```css
   @import 'tailwindcss';
   @import '../platform/styles/tokens.css';
   @import '../platform/styles/base.css';
   @source '../platform';
   ```

   `@source '../platform'` makes Tailwind read the classes the kit's components use. `base.css` brings the base layer, selection, focus ring, scrollbars, the few rules the header, mobile menu and skip link need, and `surfaces.css` (the hero background, the separators and the cards).

2. **Fonts.** In the root layout, put the kit's class names on `<html>`. They set `--font-sans`, `--font-mono` and `--font-serif`, which `tokens.css` reads:

   ```tsx
   import { fontClassNames } from '../platform/fonts'

   export default function RootLayout({ children }: { children: React.ReactNode }) {
     return (
       <html lang="en" className={fontClassNames}>
         <body className="relative isolate min-h-dvh font-sans antialiased">
           <SkipLink>Skip to main content</SkipLink>
           {children}
         </body>
       </html>
     )
   }
   ```

3. **Components.** Import from `../platform/components` (or from a single file in it). Only the scripts that render nothing (`HeaderBehavior`, `CopyBehavior`), `useCopyText`, `ThemeToggle` and `LanguagePicker` (from `../i18n`) run in the browser; everything else, `SiteHeader` and `CopyButton` included, renders on the server.

The mark files are in `platform/brand/lockup/`. They are the brand kit's own PNGs, as shipped, and `Logo` imports them, so the app copies nothing into `public/`.

## The look: two themes, plain pages, the cards

The design direction (`plan-notes/design-direction`) is in the kit as `tokens.css` (the values), `surfaces.css` (the card frame and the brand rule, pulled in by `base.css`), and the components below. Nothing here needs a new import.

**Two themes.** Dark is a black page with near-black cards; light is a white page with white cards, told apart by their edge and a small shadow. The greys are plain neutrals, and the brand blue is the one accent. The page follows the system setting, and the toggle (`ThemeToggle`, or `themeLabel` on `SiteHeader`; in the admin it is a row in the sidebar) saves the visitor's choice in this browser's `localStorage` under `theme` and puts `data-theme="dark"` or `"light"` on `<html>`. The token names are unchanged (`bg-card`, `text-link`, `border-border`), and the direction adds `border-border-strong` (the hover edge), `text-icon` (the blue of icons, as `link` is the blue of text), `gradient-from` and `gradient-to` (the brand gradient on text: the slogan's "actually" and the serif titles that opt in, see `PageStart`; each also has a `-wide` oklch twin that `gradient-text` draws where oklch is supported, with the hex pair as the fallback) and the per-theme depth (`shadow-card`, `shadow-card-hover`, `shadow-raised`, `shadow-overlay`). `tests/styles/tokens.test.ts` measures every pair in both themes (text 4.5:1, control edges and the focus ring 3:1) and fails below that.

**No flash of the wrong theme.** Put `ThemeScript` first in the root layout's `<head>`, and `suppressHydrationWarning` on `<html>`, since the script may set `data-theme` on it:

```tsx
<html lang={locale} suppressHydrationWarning className={fontClassNames}>
  <head>
    <ThemeScript />
  </head>
  <body className="min-h-dvh font-sans antialiased">
    <SiteHeader … themeLabel={t('platform.theme.switch')} />
```

The script is one constant line of the kit's own (`platform/theme/init-script.mjs`) that reads the saved choice and sets `data-theme`; with no saved choice it does nothing, and `tokens.css` follows the system by itself, live. Without script the page is the system's theme. It fits a Content Security Policy without loosening it: the admin's policy gives every script the request's nonce, and `ThemeScript` takes it (`pageNonce()` from `platform/theme/nonce` reads it in the admin's layout, which is already dynamic); a public policy from `platform/csp/` names it with the page's other scripts, one that allows inline script runs it as it is, and any other that names scripts by hash adds `themeScriptSource` from `platform/theme/hash.mjs`. Do not call `pageNonce()` from a public layout: it makes the page dynamic.

**No background.** A page is its plain colour, black or white, from top to bottom: no grid, no coloured lights, no grain, no blurred header, and the admin's content area is the same. That is on purpose: those are the patterns that make a page read as a template. Where two sections need a line between them, it is a plain `border-t`.

**Cards.** One frame, `.card` (the card colour, a 1px border, 8px corners, the theme's depth; `card-pad` is 20px, 24px from 640px). `Card`, `PlanCard`, `FeatureCard` and `StatCard` are on it. A card that leads somewhere is `interactive`, with one link carrying `card-link` that covers it: it lifts 2px on hover (not under reduced motion), its border steps to `border-strong`, and the whole card takes the focus ring. `PlanCard popular badge="Popular"` has a 1px edge in the primary blue and the filled badge, nothing else filled, the only accent on any card, because it says something: the plan most people pick; the app passes the word, the price, the specs and the button (filled for the popular plan, outline for the others), and the kit holds none of them. `FeatureCard` is a title and text, with an optional `icon` (a lucide icon in the icon blue, `text-icon`, with no tile behind it), and `StatCard` has no accent edge; on a marketing page, prefer a sentence to a big number. `LinkArrow` is a card's way onward: a semibold link-blue link with an arrow (give it `card-link` on an interactive card). The admin's `Card`, `Stat` and table frames use the same `.card`. Corners are small on purpose: 6px for controls, 8px for cards, 10px for menus and dialogs.

**Type.** `t-display` (the slogan only), `t-h1`, `t-h2`, `t-h3`, `t-lead`, `t-body`, and `t-small` are the direction's scale; there is no eyebrow label over a title. The italic serif has two jobs: the slogan's "actually" (`serif-accent gradient-text`) and a whole page title (`PageStart`, in the gradient when the app passes `gradient`, and the admin's `type.title`), never one word inside a sans title.

## Components

All text below is an example. The app passes its own, in the page's language.

**Button** takes `variant` (`default`, `outline`, `ghost`), `size` (`default`, `sm`, `lg`, `icon-sm`) and `asChild`. An icon-only button needs an `aria-label`. A Client Component that cannot afford `Button` (it brings class merging, variants and Slot with it, to every page the component is on) takes the same look from `buttonClass(variant, size)` in `button-styles.ts`, which is plain strings; an error boundary in the layout is the usual case.

```tsx
<Button asChild size="lg">
  <a href="https://billing.wslatl.com">Get started</a>
</Button>
```

**SiteHeader** shows the mark (32px, the same everywhere). On the main website the mark stands alone; the smaller apps give `appName`, which follows the mark after a thin divider. `nav` fills the bar and the mobile menu; `actions` is the right-hand area; `mobileFooter` goes under the links in the menu (a tap on any link in the menu closes it; a function gets the close callback, which only a Client Component can pass); `switcher` is the small Website, Guides, Status menu with addresses from the app. Give `localePrefixes` if the app puts the language in the path, and `languages` for the language picker (`../i18n/README.md`), which then sits in the bar from 40rem up, before `actions`, and at the end of the mobile menu below that. The kit's own words for every label here, in five languages, are under `platform.header` in the app's messages.

The header is a Server Component, so none of the code that builds its class names (class merging, button variants, icons) reaches the browser. Its one script is `HeaderBehavior`, which imports none of those: it marks the current page (`aria-current="page"`, from the router, on the links the server tagged `data-nav-link`), closes the menu after a navigation, a tap on a link or a Tab out of it, and handles Escape and a move of focus out of any `<details data-header-menu>` in the bar. Put that attribute on a menu of your own in `actions` (a Login menu, say) to get the same without a script of your own. Without script the menu still opens and closes and every link works; only the current-page mark waits, unless the app passes `currentPath`, which the server then marks itself. Keep what you pass as `actions` free of class merging and a variants library if it is a Client Component, or it ships to every page. `actions` is where an app puts its signed-out and signed-in states: a Log in button when nobody is signed in, an account menu (a `<details data-header-menu>` with the visitor's name and a Sign out button) when someone is. Pass one or the other from the layout; the slot sits after the language picker and the theme toggle and before the menu button, so it is the same place in both states and nothing shifts. Put the same links in `mobileFooter` for the phone menu.

```tsx
<SiteHeader
  homeHref="/"
  homeLabel="WSLATL Guides, home"
  appName="Guides"
  nav={[
    { label: 'Servers', href: '/servers' },
    { label: 'Discord', href: '/discord', external: true },
  ]}
  navLabel="Main"
  newTabLabel=" (opens in a new tab)"
  openMenuLabel="Open menu"
  switcher={{
    label: 'WSLATL sites',
    apps: [
      { label: 'Website', href: 'https://wslatl.com' },
      { label: 'Guides', href: 'https://knowledge.wslatl.com', current: true },
      { label: 'Status', href: 'https://status.wslatl.com' },
    ],
  }}
  actions={<Button asChild size="sm"><a href="/login">Log in</a></Button>}
  languages={{ locale: 'en', label: 'Language: English', heading: 'Choose a language' }}
/>
```

**SiteFooter** is the main website's footer: four link columns on the right, and on the left the lockup (`lockupLabel`, its accessible name) above an `about` sentence. It takes `columns` (a `title` and `links` each; the grid is built for four), a `legal` line and an optional `credit` link. The other apps use **MiniFooter** instead: one `legal` line and a few `links` (`label` names the list), as in the knowledge base and the status page.

```tsx
<SiteFooter
  columns={[{ title: 'Company', links: [{ label: 'About', href: '/about' }] }]}
  newTabLabel=" (opens in a new tab)"
  lockupLabel="WSLATL"
  about="Private hosting run by a small team in Missouri, USA."
  legal={`© ${new Date().getFullYear()} WSLATL LLC. All rights reserved.`}
  credit={{ label: 'Credits', href: '/credits' }}
/>

<MiniFooter
  legal={`© ${new Date().getFullYear()} WSLATL LLC. Private hosting run by a small team in Missouri.`}
  links={[{ label: 'wslatl.com', href: 'https://wslatl.com' }, { label: 'Privacy Policy', href: '/privacy' }]}
  label="Footer"
  newTabLabel=" (opens in a new tab)"
/>
```

**The year in `legal` keeps itself current.** Pass the line as plain text with `©` and the year, and read the year inside the function that draws the footer, never in a constant at the top of a file, which is read once. A prebuilt page keeps its build's year in the HTML, and the browser moves it on in January, never back. StaticFooter and StaticMiniFooter draw the line as it is: the 404 is drawn for each request.

**SocialLinks** is the company's social media profiles as icons, never as written names; each name is there for a screen reader. It takes `label` (the list's accessible name, "Follow us") and `newTabLabel`. Give it to a MiniFooter as `social`, or put it in a SiteFooter's `about`. It has no client code, so the 404's footers can have it too.

**PlanPicker** is the hero's plan picker: product tabs, a tier choice, the plans as radio buttons, the chosen plan's price and a Continue button, in one form. It is a Client Component. The app passes `products` (each with `tiers`, each with `plans`: `id`, `name`, `spec`, `price` as already formatted, `popular`), the form's `action` and `method` (the chosen plan is sent as `plan`, the tier as `tier`) or `continueHref` instead (below), `labels` (the form's, tablist's, tiers' and plans' names, the popular badge's word, and the button's text with `{plan}` where the name goes), `per` and a `note`. The kit holds no plans and no prices. The tabs are a tablist (arrow keys, Home and End move and choose), the tiers and plans are native radio groups, and everything takes the focus ring. The first product's plans are in the server's markup, so the form works before the script loads; the other tabs wait for it. **When the order page is on another site, or behind a redirect, use `continueHref`**, not `action`: Continue becomes a link to that address with `tier` and `plan` added. Browsers apply a page's `form-action` to every redirect a form submission follows, so a form posting to a short link that redirects to billing is blocked under `form-action 'self'`, and a link is not a form submission. A product with one tier shows no tier choice. The picker moves nothing when the tab or tier changes: an invisible, `aria-hidden` copy of the tallest panel (the most plans, under a tier choice if any product has one; plain elements, no inputs) sits in the same grid cell as the live panel, so the form's height is that of the tallest.

```tsx
<PlanPicker
  action="/order"
  labels={{ form: 'Choose a plan', products: 'Product', tiers: 'Hardware', plans: 'Plan', popular: 'Popular', continue: 'Continue with {plan}' }}
  per="/mo, billed monthly"
  note="A person reads every application."
  products={[{ id: 'vps', label: 'VPS', tiers: [{ id: 'budget', label: 'Budget', detail: 'New York', plans: [{ id: 'b-8', name: 'B-NYC-8', spec: '4 vCPU, 8 GB', price: '$16.82', popular: true }] }] }]}
/>
```

**PricingTable** is a plan table in a card, for the pricing page. `columns` are the spec headings between Plan and Price, and each row in `rows` has a `name`, one `specs` value per column, a `price`, an `href` for Order and `popular`. `labels` holds the words (plan, price, per, order, popular), `caption` names the table for a screen reader, and `newTabLabel` goes after an Order link that leaves the site. On a phone the table scrolls sideways inside the card (the card takes focus, so a keyboard can scroll it). The plan's name is the row's header cell; the popular row has the badge and the filled Order button, and the others have outline ones, each read as "Order B-NYC-8". It is a server component and holds no plans, prices or words.

**perUnit** draws a price unit such as "/mo" as two pieces of text, "/" and "mo". The page's inline data carries every text node as its own string, and Google reads a lone "/mo" there as a link and reports /mo as a 404. `PricingTable` and `PlanCard` use it for `per`; a server component that writes a unit after a price should too (`{perUnit(t('perMonth'))}`). It cannot help a client component, whose props travel in the inline data as they are.

```tsx
<PricingTable
  caption="Budget VPS plans"
  columns={['vCPU', 'RAM', 'Storage']}
  labels={{ plan: 'Plan', price: 'Price', per: '/mo', order: 'Order', popular: 'Popular' }}
  newTabLabel=" (opens in a new tab)"
  rows={[{ name: 'B-NYC-8', specs: ['4', '8 GB', '120 GB'], price: '$16.82', href: '/order/b-nyc-8', popular: true }]}
/>
```

**PageStart** is how every inner page starts: breadcrumb, serif title, one or two sentences. `variant="plain"` sets the title in bold sans with no serif and no italic, for status, notifications and the admin (the serif is the default, for wslatl.com and the knowledge base). `breadcrumbs` is the trail before the page, home included. When the page's name is in another language than the page, such as an English guide title on a Spanish page, pass `currentLang` so it is marked as that language. `gradient` draws the title with the brand gradient (`gradient-text`, on an inline span so every line of a long title gets it); it is off by default and the title keeps its plain colour. wslatl.com and the knowledge base turn it on; status keeps plain titles. No other kit heading takes the gradient on its own.

```tsx
<PageStart
  title="Partners"
  breadcrumbs={[{ label: 'Home', href: '/' }]}
  current="Partners"
  breadcrumbLabel="Breadcrumb"
>
  People who send us customers, and what they get for it.
</PageStart>
```

**BannerCard** is the one card shape: a 3:1 banner, a round picture overlapping it, the name, one line, and the thing to do. `headingLevel` is `3` where the cards sit under a section's own heading. `meta` sits under the line (icon links) and `actions` at the bottom. `featured` needs `featuredLabel`. Without pictures it shows a plain banner and the initials. When the name is in another language than the page, such as an English guide title on a Spanish page, pass `titleLang` so the heading is marked as that language. `bannerPreload` loads the banner at once, at high priority, and belongs on the first card of a page, whose banner is usually the largest thing on the first screen; every other card keeps the lazy default. `bannerFit` is `cover` by default, which fills the 3:1 box and crops what spills over; pass `contain` for a picture that must show whole, such as a 16:9 logo on a transparent background, which is then centred on the card's colour.

```tsx
<BannerCard
  name="Nxtlyfe"
  headingId="partner-nxtlyfe"
  line="Streams survival games."
  bannerSrc="/partners/nxtlyfe-banner.webp"
  pictureSrc="/partners/nxtlyfe.webp"
  featured
  featuredLabel="Featured"
  actions={<a href="/partners/nxtlyfe" className="text-sm font-medium text-link">View profile</a>}
/>
```

**Picture** is `next/image` without the `style="color:transparent"` it writes on every picture, which a policy with no inline styles blocks (`../csp/README.md`). Use it wherever a page the server draws shows a picture. It takes the same props, apart from `style`, the ones `next/image` draws with inline styles (`fill`, `placeholder`) and the load and error handlers.

**Field** and **Input**: a label, a control, a hint and an error, tied together. `error` is shown in words and marks the control invalid. Pass a function as the child to receive the props to spread, or pass an `Input` with the same `id`.

```tsx
<Field id="email" label="Email" hint="We only reply to this." error={problem}>
  {(control) => <Input {...control} name="email" type="email" autoComplete="email" required />}
</Field>
```

**StatusBadge** takes `tone` (`success`, `warning`, `danger`, `info`, `neutral`) and the word to show, and, for a set of states told apart by shape, an `icon` of their own and `size="md"`, as the admin's do. It always has an icon and a word, never colour alone. `neutral` is grey with a dashed circle, for a state with nothing to say yet, such as a location with no live data; its usual word is `platform.status.noData` ("No data") in the app's messages. `locked` is for a state nobody can change, such as a setting that is always on: the same grey with a padlock, so it never reads as "no data"; its usual word is `platform.status.locked` ("Always on").

```tsx
<StatusBadge tone="success">Operational</StatusBadge>
```

**StaticHeader** is the header with no script: the mark, `appName` and a row of `nav` links, drawn on the server, with plain `<a>` links and no menu, language picker or theme toggle. **StaticFooter** and **StaticMiniFooter** are SiteFooter and MiniFooter with the same props and plain `<a>` links (**PlainLink**, SiteLink without the router). They exist for `app/global-not-found.tsx`, whose client code Next adds to every route's first load (`../i18n/README.md`, "The 404 page's server render"); `next/link` alone is about 30 kB of it. Everywhere else use SiteHeader, SiteFooter, MiniFooter and SiteLink. `ErrorPage` always draws plain links, since the 404 draws it and a failed page is better left by a full load.

**Notice** is a message in a box: `tone` (`info`, `success`, `warning`, `danger`), an optional `title`, the words as children, optional `actions`, and `prefix`, the tone as a word for screen readers (`platform.notice.info` and its three siblings: "Note:", "Done:", "Warning:", "Error:"). The icon differs by tone, so a tone is never colour alone. `live` is `off` by default (a notice drawn with the page is not announced), `polite` for one that appears after an action and `assertive` for a problem. `variant="banner"` is full width and rounder. It is a server component with no script, and it is the one box the admin's InlineAlert draws too.

```tsx
<Notice tone="warning" title="Updates are off" prefix={t('notice.warning')}>Turn them on in Settings.</Notice>
```

**Switch**, **Dialog** and **ConfirmDialog** run in the browser, so import each from its own file (`@/platform/components/switch`, `@/platform/components/dialog`) and not from the index, which would list them for every page that imports it. The admin's own Switch, Dialog and Drawer are built on these same files.

- **Switch** is a native checkbox with `role="switch"`, so it posts with its form, toggles with Space and works without script. `label` is required; `description` sits under it; `disabledReason` makes it inactive but still focusable, with the reason read to a screen reader (a press changes nothing); `error` marks it invalid; `layout="inline"` puts the switch before its label. Controlled (`checked`, `onChange`) or uncontrolled (`defaultChecked`). Its track is 44px to touch.
- **Dialog** is a native `<dialog>` opened with `showModal`, so the page behind is inert, focus stays inside it, Escape and a click on the backdrop close it, and focus returns to what opened it. Give it `title`, `labels` (the five words under `platform.dialog`: `close`, `discardTitle`, `keepEditing`, `discard`, and `discardBody` as a function of the count, from `t('dialog.discardBody', { count })`), and either `trigger` or `open` with `onOpenChange`. `footer` holds the buttons, the primary last. `size` is `sm`, `md` or `lg`, `side="end"` (or `Drawer`) a panel from the right, `dismissible={false}` turns Escape, the backdrop and Close off, and `initialFocus` names the id to focus first. It closes with no questions unless a form inside it marks itself `data-unsaved`.
- **ConfirmDialog** is a question that interrupts (`role="alertdialog"`): `title`, the sentence as children, `confirmLabel`, `cancelLabel`, `closeLabel`, `tone` (`default` or `danger`), `open`, `onOpenChange` and `onConfirm`. Cancel comes first and has the focus, so Enter never confirms by accident.

```tsx
'use client'
import { ConfirmDialog } from '@/platform/components/dialog'

<ConfirmDialog open={open} onOpenChange={setOpen} onConfirm={remove} tone="danger" title={t('deleteTitle')} confirmLabel={t('delete')} cancelLabel={t('dialog.cancel')} closeLabel={t('dialog.close')}>
  {t('deleteBody')}
</ConfirmDialog>
```

**CopyButton** shows a value as selectable text with a Copy button. `labels` has the three words, `size` is `sm` or `lg`. It is server markup with one small script for the whole page (`CopyBehavior`, which it includes), so a page with fifty of them ships no more than a page with one.

```tsx
<CopyButton value="NXTLYFE10" labels={{ copy: 'Copy', copied: 'Copied', copyFailed: 'Could not copy, select it by hand' }} />
```

**ErrorPage** is the content of the 404 and of the crash page, with `variant` `notFound` or `crash`. It renders the page's `<main>`. Put the app's header and footer around a 404; the crash page is rendered on its own.

```tsx
// not-found.tsx
<ErrorPage
  variant="notFound"
  code="404"
  heading="That page is not here"
  destinations={[{ label: 'Pricing', href: '/pricing' }]}
  actions={<Button asChild><Link href="/">Back to the home page</Link></Button>}
>
  The address may have moved, or it may never have existed.
</ErrorPage>

// error.tsx (a client component)
<ErrorPage
  variant="crash"
  heading="Something broke on our side"
  actions={<Button type="button" onClick={() => retry()}>Try again</Button>}
>
  Please try again, or tell us on <a href="/discord" className={errorLinkClassName}>Discord</a>.
</ErrorPage>
```

**GlobalErrorPage** is for `app/global-error.tsx`, the last resort when a root layout itself crashes. Then the stylesheet, the fonts and the router may all be gone, so it brings its own `<html>` and `<body>`, styles everything inline with the token values, and goes home with a plain link. Take the language from the address, and use `globalErrorLinkStyle` for a link in the text.

```tsx
'use client'
export default function GlobalError({ retry }: { retry: () => void }) {
  return (
    <GlobalErrorPage lang="en" title="Something went wrong | WSLATL" heading="Something went wrong" retryLabel="Try again" onRetry={retry} homeHref="/" homeLabel="Back to the home page">
      Please try again, or tell us on <a href="/discord" style={globalErrorLinkStyle}>Discord</a>.
    </GlobalErrorPage>
  )
}
```

Also exported: `Main` and `SkipLink` (the landmark and the first link in `<body>`), `Breadcrumbs`, `SiteLink` (internal and off-site links; off-site opens in a new tab and says so), `Logo`, `useCopyText`, and `cn` from `../lib/cn`.

## Wide content in a grid

WebKit (Safari, every iPhone browser) gives a grid or flex item a minimum width of its content's natural width ("min-width: auto"), and takes that width from a picture set to `w-full` or from a table's columns, where Chromium and Firefox do not. One wide banner then stretched its track, its card and the page, and the page scrolled sideways. The kit settles it in three places, and an app's own markup follows the same rules:

- `base.css` gives every direct child of `.grid` and `.inline-grid` `min-width: 0`, so a grid item can shrink below its content. An item that must not shrink says so with a `min-w-*` utility, which wins.
- A grid with no `grid-cols-*` at the smallest width has one `auto` column, which grows to its widest item. Write `grid-cols-1` (Tailwind's is `minmax(0, 1fr)`), and `minmax(0, 1fr)` instead of a bare `1fr` in a column template.
- A picture that may be wider than its box is taken out of the flow (`absolute inset-0 size-full`, as `BannerCard` does inside its 3:1 box) or has `max-w-full`. Do not set a `max-width` of the picture's own width on one that also has `w-full`: it restores the natural width as the minimum.

### Wide tables

A table that is wider than a phone goes in a scroll wrapper, which is a labelled, focusable `section` (a scroll area the keyboard can reach) so the keyboard can scroll it, with `min-w-0 max-w-full` so that as a grid or flex item it cannot grow to the table's width, and the width the table needs on the inner box:

```tsx
<section aria-label="Plans and prices" tabIndex={0} className="max-w-full min-w-0 overflow-x-auto rounded-xl border">
  <div className="min-w-[40rem]">
    <table className="w-full text-left text-sm">{/* caption, thead, tbody */}</table>
  </div>
</section>
```

A table that is only shown where there is room (`hidden @min-[44rem]:block` in an `@container`) needs no wrapper, but its container must be a grid item the rules above apply to. Both are in the test app's `/stress` page, which the quality gate runs in WebKit.
