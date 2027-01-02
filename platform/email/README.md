# Email template

One look for every email every WSLATL app sends: the billing panel's. A 600px card on a grey canvas, a thin bar in the brand colour, the dark header with the logo, the white body, and a footer with the company, its contacts, the legal links and why the reader got the email. It has a dark version, phone rules, and the Outlook handling billing has, and every email comes with a plain-text version.

Each app passes one brand object and keeps its own messages: the kit owns the frame and the parts, the app owns what its emails say.

Open [`sample.html`](./sample.html) in a browser to see every part in one email.

## Using it

```ts
import { createEmail, defineEmailBrand } from '../platform/email'

// Once, where the app keeps its settings. A wrong address or colour throws here, in the first test.
export const brand = defineEmailBrand({
  name: 'WSLATL Status',
  legalName: 'WSLATL LLC',
  url: 'https://status.wslatl.com',
  supportEmail: 'support@example.com', // the app's real support address
  helpCenterUrl: 'https://knowledge.wslatl.com/',
  legal: { terms: 'https://wslatl.com/legal/terms', privacy: 'https://wslatl.com/legal/privacy', refunds: 'https://wslatl.com/legal/refund' },
})

// One message, in the reader's language (English unless it is one of the other four).
export function incidentEmail(incident: Incident, locale: string) {
  const mail = createEmail(brand, { locale })
  return mail.render({
    subject: `Investigating: ${incident.title}`,
    preheader: `${incident.title}. Started ${incident.startedAt}.`,
    label: 'Status',
    audience: 'guest',
    reason: 'You get this because you subscribed to incident notices.',
    unsubscribeUrl: incident.unsubscribeUrl,
    body: [
      mail.pill('Investigating', 'warning'),
      mail.heading(incident.title),
      mail.paragraphs(incident.updates),
      mail.summary([
        { label: 'Status', value: 'Investigating', tone: 'warning' },
        { label: 'Started', value: incident.startedAt },
      ]),
      mail.button('See the full timeline', incident.url),
      mail.help(),
    ],
  })
}

// subject: one clean line for the mail header. html and text: the two alternatives of one message.
const { subject, html, text } = incidentEmail(incident, 'es')
await transport.sendMail({ to, subject, html, text })
```

A string in `body` (or a list of strings and inline parts) is a paragraph. `null`, `undefined` and `false` are left out, so a part can be added on a condition: `paid && mail.pill('Paid', 'success')`.

## The brand object

| Field | What it is |
| --- | --- |
| `name` | The app as the header names it, beside the mark, and the logo's alt text: "WSLATL Status". Required. |
| `shortName` | The name in running words, such as the reason line. Defaults to `name` without a legal ending such as LLC. |
| `legalName` | The company's legal name, the footer's first line. Required. |
| `url` | The app's own address. The logo links to it, the reason line names its host, and edited wording may link to it alone. Required. |
| `address` | The postal address, one line or a list of lines (joined with commas). |
| `phone`, `supportEmail` | The footer's contacts. The help line links the support address. The phone is hidden on a phone's narrow screen, as in billing. |
| `helpCenterUrl` | The help centre. One address, or one for each of the five languages. |
| `legal` | `{ terms, privacy, refunds }`, each one address or one for each language. Only those given are shown. |
| `social` | The social media profiles, as icons: `SHARED_SOCIAL` for the company's (TikTok, YouTube, Instagram, X). None are shown unless given. |
| `colors` | `{ brand, brandDark, header }` as `#rrggbb`. Default `#0079CE`, `#005fa3` and `#0F090B`. Each must give the words drawn on it 4.5:1 or more (white on the brand colour and its dark shade, the name and label on the header colour), or the brand throws an `EmailBrandError`: a light brand colour such as `#f59e0b` gives the button's words 2.1:1. |
| `logo` | The wide logo for a dark background, `{ url, width, height }` with the file's own size. Defaults to the shared one. `null` shows the mark beside the name. |
| `markUrl` | The square mark. Defaults to the shared one. |
| `reasons` | The reason line for an audience, when the kit's wording does not fit the app: `{ guest: '...' }`, one string or one for each language. |
| `gateway` | `false` leaves out the `<!--WSLATL:UNSUBSCRIBE-->` comment, for mail that never passes through the WSLATL mail gateway. |

Nothing about the company is built in: an app that leaves out its address or phone gets no address or phone, never a made-up one.

## The message

`render({ subject, preheader?, label?, audience?, optional?, reason?, unsubscribeUrl?, body })`:

- `subject` is the page title too, and comes back on one line, with nothing a mail header could trip on.
- `preheader` is the line an inbox shows beside the subject. Say the fact here, not a greeting. It is hidden in the email and left out of the text.
- `label` is the small uppercase word at the right of the header: Billing, Security, Status.
- `audience` (customer, marketing, staff or guest) picks the footer's reason line. `optional: true` tells a customer they can choose not to get this kind of email. `reason` replaces the line for this message.
- `unsubscribeUrl` is a signed unsubscribe link of the app's own. It also comes back as `headers['List-Unsubscribe']`, and with `unsubscribeOneClick: true` (the address takes a POST of `List-Unsubscribe=One-Click` and unsubscribes at once, RFC 8058) as `List-Unsubscribe-Post` too. Send `headers` with the email. One click needs an https address. For marketing it reads "Unsubscribe from marketing email. You will still get invoices, service notices and security email about your account."
- The footer always ends with `<!--WSLATL:UNSUBSCRIBE-->`, which the mail gateway fills with its own links, unless the brand turns it off. The comment is only in the HTML: the gateway adds its own unsubscribe lines to the end of the text version.
- The bars between the footer's links are hidden from screen readers, and a line may break after each, so a long row wraps on a phone in any language.

## The parts

Each part is a function that returns the part: a frozen object with its `html` and its `text` (`String(part)` is its HTML). The kit draws HTML only from a part it made itself, so a part can sit inside another, and every string is words: escaped, made one line, and cleaned of the em dash, the en dash and the middle dot. That holds for a string copied from a part's `html` too, so a customer who sends back the HTML of a link they were sent gets it shown as text, never as a link. A kit keeps nothing from one message to the next, so one kit can serve many messages.

| Part | What it is |
| --- | --- |
| `heading(text)` | The h1: 24px, 800, 22px on a phone. |
| `text(content, { small?, muted?, marginBottom? })` | One paragraph. `content` can mix words and inline parts: `mail.text(['Write to ', mail.link('us', url), '.'])`. |
| `paragraphs(items, options?)` | One paragraph for each item. |
| `button(label, url)` | The one thing to do. Full width on a phone, a real button in Outlook. |
| `callout(tone, content, { title? })` | A boxed note with a 4px bar: success, info, warning, danger or neutral. With no title, it takes its tone's word in the email's language (Done, Note, Warning, Important; none for neutral), so the tone is never told by colour alone. |
| `pill(label, tone?)` | A small rounded label above the heading: Paid, Overdue. |
| `summary(rows, { stacked? })` | Facts in a box. A row is `{ label, value, tone?, mono?, href?, total? }`, `{ heading }` or `{ divider: true }`. |
| `steps(items)` | Numbered steps, each `{ title, note?, state?: 'done' \| 'now' \| 'todo' }`. A done or current step says so in words for a screen reader too, in the email's language; the tick is hidden from it. |
| `highlight(label, value, { note?, mono?, tone? })` | One value set large, such as an amount due, or a code (`mono`). |
| `quote(content, { who? })` | Someone's words set apart. |
| `bullets(items)` | A list. |
| `divider()` | A line between two sections. |
| `link(label, url)`, `strong(text)` | Inside a line of text. |
| `links(items)` | A row of links, separated by a spaced bar. Each link stays whole and a line may break after a bar, so a long row wraps on a phone. |
| `help({ lead?, reference?, replyable? })` | The one help line at the end: the support address, or the help centre. |

Every part drawn as a table (the button, the callout, the pill, the summary, the steps, the highlight, the quote, the list) has the space under it as the padding of a cell around it, never as a margin on the table, which Outlook for Windows does not draw. A button and a summary also take 8px above them, and a highlight 4px, as billing's margins give. Codes and IDs (`mono`) carry the class `wm-mono`, which keeps them in Consolas in Outlook for Windows, where everything else is made Segoe UI.

Every address a part or the brand takes must be a full `https:` or `http:` one. Anything else (`javascript:`, `data:`, `mailto:`, a relative address, one with a password, white space or a control character in it) throws an `EmailLinkError`, so the mistake shows in a test and not in an inbox. The support address in the footer and the help line is the brand's, checked as a plain email address.

## Wording an admin edits

`mail.editable(wording, data, fixed)` returns the body for wording an app lets its admins edit, as the billing panel's EmailTemplateRenderer does:

```ts
const body = mail.editable(
  { heading: stored.heading, body: stored.body, buttonLabel: stored.buttonLabel },
  { name: user.name, invoice: { number: '1042' } },
  { button: { label: 'See the invoice', url: invoiceUrl }, facts: [mail.summary(rows)] },
)
mail.render({ subject: mail.fill(stored.subject, data), preheader: mail.fill(stored.preheader, data), body })
```

- The stored text is never compiled or run. `{{ name }}` and `{{ invoice.number }}` are replaced by a plain search with values from `data`, escaped. A name `data` does not have renders empty, and so does one the reader would see glued into an address (`https://example.com/?u={{ resetUrl }}`), so no editor can send a reader's link or code to a site of their choosing. What decides it is the wording as the reader gets it, in the HTML and in the text: each placeholder's word (what lies between the white space around it) is read with the tags the kit drops or rebuilds gone and the entities read, and the placeholder renders empty when that word holds a scheme, `mailto:`, an `@`, `www.` or `//`, a host name anywhere, an IP address, or a dot right beside it. Quotes, brackets and parentheses do not part a placeholder from an address, since a mail client's autolinker reads straight through them.
- Stored wording is read up to `MAX_WORDING_LENGTH` (20,000) characters and the rest is left out; an app's editor should refuse longer wording when it is saved. Every step takes time in step with the length, so no wording can hold up the emails it is used in.
- The body is split on blank lines into paragraphs, a single new line a line break. Only `<strong>`, `<b>`, `<em>`, `<i>`, `<br>` and `<a href="...">` are kept, rebuilt by the kit, and a link only when it goes to the brand's own host. Any other tag shows as the text it is.
- The heading and the button label are plain text, escaped once.
- The button's address and the facts come from the message (`fixed`), never from the wording. The help line is on unless `fixed.help` is `false`.

## The five languages

`createEmail(brand, { locale })` takes one of `en`, `es`, `fr`, `de` and `pt`. It sets the email's `lang`, and words the frame's own text in that language: the footer's link names, the reason lines, the unsubscribe line, the help line and the steps in the text version (`words.ts`). The app's own words it writes as given, so an app passes them in the reader's language. A brand's help centre and legal pages can give an address for each language, so a reader in Spanish is sent to the Spanish page, built with the same `localePath` the pages use:

```ts
import { localePath, locales, type Locale } from '../platform/i18n/config'

const inEachLanguage = (path: string) =>
  Object.fromEntries(locales.map((locale) => [locale, `https://wslatl.com${localePath(locale, path)}`])) as Record<Locale, string>
const legal = { terms: inEachLanguage('/legal/terms'), privacy: inEachLanguage('/legal/privacy') }
```

Link only to pages that exist in every language given: a link to a page that is not there is a broken link in someone's inbox.

## Dark mode

The light colours are written inline. The dark ones are in the frame's `@media (prefers-color-scheme: dark)` block, with Outlook.com's `[data-ogsc]` rules beside it. The header is dark in both, so the one dark-background logo serves both and no picture is swapped. A callout keeps its bar in its tone's colour and a quote in the brand colour: the block sets their other three sides apart, never the whole `border-color`. For an admin preview that shows the dark version in any browser:

```ts
import { forceDark } from '../platform/email'
const preview = forceDark(html) // the dark block's media query becomes @media all
```

## Contrast

Every word reads at 4.5:1 or more on what it is drawn on, light and dark, the 11px reason line included: `tests/email/contrast.test.ts` measures every text colour of `tokens.ts` on every surface and tone it sits on. The muted grey is billing's `#6b7280` a shade darker, `#646b79`, for that. Only the bars between links, which carry no words and are hidden from screen readers, are lighter.

## The pictures

The shared logo and mark live once on wslatl.com, at `https://wslatl.com/email/wslatl-wide-dark.png` (196 by 56, drawn at 98 by 28) and `https://wslatl.com/email/wslatl-mark.png` (64 by 64, drawn at 32 by 32). The kit adds `?v=` with `EMAIL_ASSET_VERSION`; bump it in `brand.ts` when a file changes there, so no client shows the old one. The social media icons are there too, as `social-tiktok.png`, `social-youtube.png`, `social-instagram.png` and `social-x.png` (48 by 48, drawn at 24 by 24). Every picture must be an absolute address anyone can reach. There are no other icons and no web fonts.

Until all of them answer there, every email of every app shows a broken picture, so the tag check asks for them before each release, as a mail client would: one request, no redirect, a PNG of the right size. To ask now: `EMAIL_ASSETS_LIVE=1 npx vitest run tests/email/assets.test.ts`.

## The plain-text version

`render` returns `text` beside `html`: every part as a block of its own, links written out (`label (address)`, a button as its label then its address on a line of its own), then `--` and the footer. It has no HTML, no entities and no space at the end of a line.

## renderEmail

`renderEmail(parts)`, as the status app calls it, takes the same parts and returns the same `{ html, text }`, with the same checks (`mailto:` links and `cid:` pictures included) and the same plain-text version. One check is new: the logo needs its alt text, the name it shows, since it is all the header holds, or it throws an `EmailBrandError`. `signOff.social` takes the same profiles as the brand's `social`, drawn as icons under the sign-off's link; to attach the icons, pass `SHARED_SOCIAL` with each `iconUrl` changed to its `cid:`. It is drawn with this frame now, with its logo in the dark header, its rows in a summary box and its footer lines in the frame's footer. A new message is better built with `createEmail`, which adds the brand's footer, the reason line and the help line.

## Search engines

The head says `noindex, nofollow`: an email is for its reader, so a copy served as a page (an admin's preview, a web version) stays out of search results, and no crawler follows its links, which can be a reader's own (a reset, a sign-in, an unsubscribe). The `<title>` is the subject and `lang` the email's language.

## Changing it

`tokens.ts` holds every colour and size, `frame.ts` the frame, `parts.ts` the parts, `editable.ts` the editable renderer and `words.ts` the frame's words. `sample.html` is checked by `tests/email/sample.test.ts`: after a change, run `UPDATE_EMAIL_SAMPLE=1 npm test` once to write it again, and look at it. `EMAIL_SCREENSHOTS=<folder> npx vitest run tests/email/screenshots.test.ts` renders the sample emails into that folder and takes pictures of them in light and dark, at 600 and 375 pixels wide, with the Chrome or Edge installed on the machine.
