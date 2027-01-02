import { EmailBrandError, readSocial, type EmailSocial, type Theme } from './brand'
import { frameHtml, lineFooter, logoSize } from './frame'
import * as part from './parts'
import { IMAGE_PROTOCOLS, LINK_PROTOCOLS, clean, safeUrl } from './text'
import { color } from './tokens'

/**
 * renderEmail: an email from plain parts, as the status app has built its
 * emails from the start. It is drawn with the shared frame now,
 * the billing panel's design (frame.ts and parts.ts), and its parts, its
 * checks and its plain-text version are as they were. A new message is
 * better built with createEmail, which adds the brand's footer, the reason
 * line, the help line and the rest of the parts.
 */

export interface EmailLink {
  label: string
  /** An https, http or mailto address. Anything else is refused. */
  url: string
}

export interface EmailRow {
  label: string
  value: string
  /** Set the value in the monospace face: a code, an address, an ID or an amount. */
  mono?: boolean
}

export interface EmailParts {
  /** The message's language, such as `en`. Defaults to `en`. */
  lang?: string
  /** The page title some clients show. Defaults to the heading. */
  title?: string
  /** The line an inbox shows beside the subject. Say the fact here, not a greeting. */
  preheader: string
  /**
   * The real logo artwork, as an address of a picture: the shipped lockup,
   * never typed text. Use a `cid:` address for a picture attached to the
   * message. It sits in the frame's dark header, so it must be the version
   * for a dark background.
   */
  logo: {
    url: string
    /** The name the picture shows, read out or shown when it is not. Required: an empty one throws an EmailBrandError. */
    alt: string
    /** The picture's shape in pixels, 140 by 40 unless set. It is drawn 28 pixels tall, at most 200 wide. */
    width?: number
    height?: number
  }
  heading: string
  paragraphs: string[]
  /** A code to type in, such as a sign-in code, set large. */
  code?: string
  /** Facts as label and value pairs: dates, amounts, IDs, the service affected. */
  rows?: EmailRow[]
  /** The one thing to do. Its address is written out in full under it too. */
  button?: { label: string; url: string }
  /**
   * A sign-off: the mark at 32px, then the name, then the role, then a
   * direct Discord or email link. No slogan.
   */
  signOff?: {
    name: string
    role: string
    link: EmailLink
    /** The mark, drawn at 32 by 32 pixels. Leave out for a sign-off without it. */
    markUrl?: string
    /** Social media profiles, as icons under the link: SHARED_SOCIAL for the company's. An icon may be a `cid:` picture. */
    social?: readonly EmailSocial[]
  }
  /** Small print at the bottom: why this was sent, and links such as unsubscribe. */
  footer?: (string | EmailLink)[]
}

export interface RenderedEmail {
  html: string
  text: string
}

const LANG = /^[A-Za-z]{2,3}(-[A-Za-z0-9]{2,8})*$/

/** renderEmail has no brand, so it draws with the shared colours. */
const THEME: Theme = Object.freeze({ brand: color.brand, brandDark: color.brandDark, header: color.header })

function size(value: number | undefined, fallback: number): number {
  return Number.isInteger(value) && (value as number) >= 1 && (value as number) <= 600 ? (value as number) : fallback
}

/** A link's words and address, both cleaned, the address refused unless it is one a link may have. */
const link = (value: EmailLink, what: string) => ({
  label: clean(value.label) || clean(value.url),
  url: safeUrl(value.url, what, LINK_PROTOCOLS),
})

/**
 * The logo's alt text: the name the picture shows, which is all the header
 * holds. Without it, an email whose pictures are not loaded, or one read
 * out, would start with nothing to say who sent it, so it is required.
 */
function logoAlt(value: unknown): string {
  const alt = clean(value)
  if (!alt) throw new EmailBrandError('the logo needs alt text: the name it shows, read out or shown when pictures are off')
  return alt
}

/** Everything cleaned, escaped and checked once, so the HTML and the text are built from the same facts. */
function prepare(parts: EmailParts) {
  const heading = clean(parts.heading)
  return {
    lang: typeof parts.lang === 'string' && LANG.test(parts.lang) ? parts.lang : 'en',
    title: clean(parts.title) || heading,
    preheader: clean(parts.preheader),
    logo: {
      url: safeUrl(parts.logo?.url, 'logo address', IMAGE_PROTOCOLS),
      alt: logoAlt(parts.logo?.alt),
      width: size(parts.logo?.width, 140),
      height: size(parts.logo?.height, 40),
    },
    heading,
    paragraphs: (parts.paragraphs ?? []).map(clean).filter(Boolean),
    code: clean(parts.code),
    rows: (parts.rows ?? [])
      .map((row) => ({ label: clean(row.label), value: clean(row.value), mono: row.mono === true }))
      .filter((row) => row.label || row.value),
    button: parts.button ? link(parts.button, 'button address') : undefined,
    signOff: parts.signOff
      ? {
          name: clean(parts.signOff.name),
          role: clean(parts.signOff.role),
          link: link(parts.signOff.link, 'sign-off link'),
          markUrl: parts.signOff.markUrl ? safeUrl(parts.signOff.markUrl, 'mark address', IMAGE_PROTOCOLS) : undefined,
          social: readSocial(parts.signOff.social, IMAGE_PROTOCOLS),
        }
      : undefined,
    footer: (parts.footer ?? [])
      .map((line) => (typeof line === 'string' ? clean(line) : link(line, 'footer link')))
      .filter((line) => (typeof line === 'string' ? line !== '' : true)),
  }
}

type Prepared = ReturnType<typeof prepare>

function renderHtml(m: Prepared): string {
  const body: part.Block[] = [part.heading(m.heading), ...m.paragraphs.map((paragraph) => part.paragraph(part.words(paragraph)))]
  if (m.code) body.push(part.highlight('', m.code, { mono: true }))
  if (m.rows.length > 0) {
    body.push(part.summary(m.rows.map((row) => ({ kind: 'row', label: row.label, value: row.value, mono: row.mono, total: false }))))
  }
  if (m.button) body.push(part.button(THEME, m.button.label, m.button.url), part.address(m.button.url))
  if (m.signOff) body.push(part.signOff(m.signOff))
  return frameHtml({
    lang: m.lang,
    title: m.title,
    preheader: m.preheader,
    theme: THEME,
    header: {
      logo: { url: m.logo.url, alt: m.logo.alt, ...logoSize(m.logo.width, m.logo.height) },
      markUrl: null,
      name: '',
      href: null,
      label: '',
    },
    body: body.map((block) => block.html).join('\n'),
    footer: m.footer.length > 0 ? lineFooter(m.footer).html : null,
  })
}

function renderText(m: Prepared): string {
  const blocks: string[] = [m.heading, ...m.paragraphs]

  if (m.code) blocks.push(`    ${m.code}`)
  if (m.rows.length > 0) blocks.push(m.rows.map((row) => `${row.label}: ${row.value}`).join('\n'))
  if (m.button) blocks.push(`${m.button.label}:\n${m.button.url}`)
  if (m.signOff) blocks.push(part.signOff(m.signOff).text)
  if (m.footer.length > 0) {
    blocks.push(
      '--\n' + m.footer.map((line) => (typeof line === 'string' ? line : `${line.label}: ${line.url}`)).join('\n'),
    )
  }

  return blocks.join('\n\n') + '\n'
}

/**
 * Builds one email from plain parts. Returns the HTML and a plain-text
 * version that reads well on its own, to send together as the two
 * alternatives of one message.
 *
 * Every word is escaped for HTML, cleaned of anything that could start a new
 * line or flip the text's direction, and has any em dash, en dash or middle
 * dot changed, because the brand writes with none. A link or picture address
 * that is not https, http, mailto (or `cid:` for a picture) throws an
 * EmailLinkError rather than being dropped without a word, and a logo with
 * no alt text an EmailBrandError.
 */
export function renderEmail(parts: EmailParts): RenderedEmail {
  const prepared = prepare(parts)
  return { html: renderHtml(prepared), text: renderText(prepared) }
}
