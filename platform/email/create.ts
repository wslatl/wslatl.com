import { defaultLocale, isLocale, type Locale } from '../i18n/config'
import { AUDIENCES, readBrand, type Audience, type Brand, type EmailBrand } from './brand'
import { editableBody, fillPlain, type EmailData } from './editable'
import { footer, frameHtml, logoSize, type FooterLink } from './frame'
import * as part from './parts'
import { EmailLinkError, WEB_PROTOCOLS, clean, cleanInline, safeUrl } from './text'
import type { Tone } from './tokens'
import { emailWords } from './words'

declare const emailPart: unique symbol

/**
 * A part the kit made: its HTML, and the same as plain text. It is a frozen
 * object the kit keeps a note of when it makes it, and only such an object
 * is ever drawn as HTML. A string never is, whatever it looks like, even
 * one copied from a part's html, so nothing a customer typed can become a
 * link or a button. String(part) is its HTML.
 */
export type EmailPart = { readonly html: string; readonly text: string; readonly [emailPart]: true }

/**
 * What a part takes as words: text, a number, a part the kit made that
 * sits inside a line (a link, bold words), or a list of these, which join up
 * as written. Every string is words, and is escaped: no string can become
 * HTML by looking like it. null, undefined and false are left out, so a
 * part can be added on a condition.
 */
export type EmailContent = string | number | EmailPart | null | undefined | false | readonly EmailContent[]

export type { EmailData } from './editable'

export type TextOptions = part.TextOptions

/** A row of a summary box: a fact, a small heading over the facts after it, or a line between them. */
export type SummaryRow =
  | {
      label: string
      value: string | number
      /** Colours the value, such as success for Paid or danger for Declined. */
      tone?: Tone
      /** Sets the value in the monospace face: a code, an ID, an address. */
      mono?: boolean
      /** Makes the value a link. An https or http address. */
      href?: string
      /** The total row: the value larger and bolder. */
      total?: boolean
    }
  | { heading: string }
  | { divider: true }

export type EmailStep = {
  title: string
  note?: string
  /** done shows a tick, now a ring in the brand colour, todo (the default) a grey ring. */
  state?: 'done' | 'now' | 'todo'
}

/** A link the kit's parts take: its words, and an https or http address. */
export type WebLink = { label: string; url: string }

export type HelpOptions = {
  /** The words before the help sentence. "Questions?" in the email's language unless set. */
  lead?: string
  /** Something the reader should mention when they write, such as an invoice number. */
  reference?: string
  /** True when the reader can reply to the email itself. */
  replyable?: boolean
}

/** Wording an admin edits and the app stores, as the editable renderer reads it. */
export type EditableWording = {
  heading?: string
  body: string
  buttonLabel?: string
}

/** What a message keeps whatever its wording says: never editable. */
export type FixedParts = {
  /** The button, from the message itself. Its label is the one used when the stored label is blank. */
  button?: WebLink
  /** Parts before the button: the facts the email exists to deliver, such as a summary or a code. */
  facts?: readonly EmailContent[]
  /** Parts after the button, such as a row of links. */
  after?: readonly EmailContent[]
  /** The help line at the end: on unless false. */
  help?: boolean | HelpOptions
}

export type EmailMessage = {
  /** The subject. It is the page's title too, and comes back cleaned to one line for the mail header. */
  subject: string
  /** The line an inbox shows beside the subject. Say the fact here, not a greeting. */
  preheader?: string
  /** The small uppercase label at the right of the header, such as Billing or Status. */
  label?: string
  /** Who the email is for, which decides the footer's reason line. customer unless set. */
  audience?: Audience
  /** For a customer: true when they can choose not to get this kind of email. */
  optional?: boolean
  /** A reason line of the message's own, when the audience's does not fit. */
  reason?: string
  /** A signed unsubscribe link of the app's own, such as for marketing email. It is also sent as the List-Unsubscribe header. */
  unsubscribeUrl?: string
  /**
   * True when unsubscribeUrl takes a POST of "List-Unsubscribe=One-Click"
   * and unsubscribes at once, with no page to confirm (RFC 8058). Adds the
   * List-Unsubscribe-Post header, which Gmail and Yahoo ask of bulk mail.
   * Needs an https unsubscribeUrl.
   */
  unsubscribeOneClick?: boolean
  /** The body, from the kit's parts. A string or a list of words is a paragraph. */
  body: readonly EmailContent[]
}

export type RenderedMessage = {
  /** The subject on one line, with no character a mail header could trip on. */
  subject: string
  html: string
  /** The plain-text version: the same email, readable, with every link written out. */
  text: string
  /**
   * Headers to send with it: List-Unsubscribe when the message has an
   * unsubscribeUrl, and List-Unsubscribe-Post too for one click. Empty
   * otherwise. The mail gateway adds its own for the email it relays.
   */
  headers: Record<string, string>
}

export type EmailKit = {
  readonly locale: Locale
  heading(text: string): EmailPart
  /** One paragraph. */
  text(content: EmailContent, options?: TextOptions): EmailPart
  /** Several paragraphs, one for each item. */
  paragraphs(items: readonly EmailContent[], options?: TextOptions): EmailPart
  button(label: string, url: string): EmailPart
  /** A boxed note. With no title, a success, info, warning or danger note is titled with its tone in a word, so the tone is never told by colour alone. */
  callout(tone: Tone, content: EmailContent, options?: { title?: string }): EmailPart
  pill(label: string, tone?: Tone): EmailPart
  summary(rows: readonly SummaryRow[], options?: { stacked?: boolean }): EmailPart
  steps(items: readonly EmailStep[]): EmailPart
  highlight(label: string, value: string | number, options?: { note?: string; mono?: boolean; tone?: Tone }): EmailPart
  quote(content: EmailContent, options?: { who?: string }): EmailPart
  bullets(items: readonly EmailContent[]): EmailPart
  divider(): EmailPart
  link(label: string, url: string): EmailPart
  links(items: readonly WebLink[]): EmailPart
  strong(text: string | number, options?: { nowrap?: boolean }): EmailPart
  help(options?: HelpOptions): EmailPart
  /** Stored plain text, such as a subject or a preheader, with its {{ placeholders }} filled. */
  fill(stored: string | undefined, data: EmailData): string
  /** The body parts for an admin's edited wording: the heading, the body, the message's own facts and button, the help line. */
  editable(wording: EditableWording, data: EmailData, fixed?: FixedParts): EmailPart[]
  render(message: EmailMessage): RenderedMessage
}

/**
 * Every part the kit made, and whether it sits inside a line of text (a
 * link, bold words) or in the body on its own. Held weakly, so a part is
 * forgotten once the app lets go of it, and a kit keeps nothing from one
 * message to the next.
 */
const madeParts = new WeakMap<object, boolean>()

/** What every part inherits: String(part) is its HTML. */
const PART = Object.freeze({
  toString(this: { readonly html: string }): string {
    return this.html
  },
})

/** A part, frozen, and noted as one the kit made. */
function partOf(block: part.Block, inline = false): EmailPart {
  const made = Object.freeze(Object.assign(Object.create(PART) as object, { html: block.html, text: block.text })) as EmailPart
  madeParts.set(made, inline)
  return made
}

/** The part that draws nothing, for a part given no words. It can sit anywhere. */
const NONE: EmailPart = partOf(part.EMPTY, true)

/** True for a part the kit made, and never for anything else, however it looks. */
function isPart(value: unknown): value is EmailPart {
  return typeof value === 'object' && value !== null && madeParts.has(value)
}

const tidy = (text: string) => text.replace(/ {2,}/g, ' ').trim()

/** An address a part or the frame may link: https or http, or an EmailLinkError. */
const web = (url: unknown, what: string) => safeUrl(url, what, WEB_PROTOCOLS)

/**
 * The email kit for one brand, in one of the five languages (English unless
 * `locale` names another): the parts, the frame and the editable renderer.
 * Make one for each email, or keep one for each language: a kit keeps
 * nothing from one message to the next.
 *
 *   const mail = createEmail(brand, { locale: 'es' })
 *   const { subject, html, text } = mail.render({
 *     subject: 'Payment received',
 *     preheader: 'We got your payment of $12.00 for invoice 1042.',
 *     label: 'Billing',
 *     body: [mail.pill('Paid', 'success'), mail.heading('Payment received'), mail.text('Thanks.'), mail.help()],
 *   })
 *
 * The brand is checked first: a wrong address throws an EmailLinkError and
 * anything else wrong an EmailBrandError. So does a part given an address
 * that is not https or http.
 */
export function createEmail(brand: EmailBrand, options: { locale?: string } = {}): EmailKit {
  const b: Brand = readBrand(brand)
  const locale: Locale = isLocale(options.locale) ? options.locale : defaultLocale
  const say = emailWords[locale]
  const none = NONE

  /** A part from a block: the part that draws nothing when the block is empty. */
  const keep = (block: part.Block, inline = false): EmailPart => (block.html === '' ? none : partOf(block, inline))

  /** Words for inside a line: strings and numbers escaped, the kit's own inline parts kept, any other object left out. */
  const inline = (content: EmailContent): part.Block => {
    if (content === null || content === undefined || content === false) return part.EMPTY
    if (Array.isArray(content)) {
      const blocks = (content as readonly EmailContent[]).map(inline)
      return { html: blocks.map((block) => block.html).join(''), text: blocks.map((block) => block.text).join('') }
    }
    if (typeof content === 'object') {
      if (!isPart(content)) return part.EMPTY
      if (!madeParts.get(content)) throw new TypeError('A part such as a button, a callout or a summary cannot sit inside a line of text. Put it in the body on its own.')
      return { html: content.html, text: content.text }
    }
    return part.words(cleanInline(content))
  }

  /** A paragraph's words, with the space at either end of the line left off. */
  const line = (content: EmailContent): part.Block => {
    const block = inline(content)
    return { html: block.html.trim(), text: tidy(block.text) }
  }

  const kit: EmailKit = {
    locale,

    heading(text) {
      const shown = clean(text)
      return shown ? keep(part.heading(shown)) : none
    },

    text(content, textOptions) {
      const block = line(content)
      return block.html ? keep(part.paragraph(block, textOptions)) : none
    },

    paragraphs(items, textOptions) {
      const blocks = items.map(line).filter((block) => block.html !== '').map((block) => part.paragraph(block, textOptions))
      return keep({ html: blocks.map((block) => block.html).join('\n'), text: blocks.map((block) => block.text).join('\n\n') })
    },

    button(label, url) {
      const href = web(url, 'button address')
      return keep(part.button(b.theme, clean(label) || href, href))
    },

    callout(tone, content, calloutOptions = {}) {
      const t = part.toneOf(tone)
      const block = line(content)
      const title = clean(calloutOptions.title)
      if (!block.html && !title) return none
      return keep(part.callout(t, block, title || toneWord(t)))
    },

    pill(label, tone = 'neutral') {
      const shown = clean(label)
      return shown ? keep(part.pill(shown, part.toneOf(tone))) : none
    },

    summary(rows, summaryOptions = {}) {
      const list = rows.flatMap((row): part.Row[] => {
        if (typeof row !== 'object' || row === null) return []
        if ('divider' in row) return row.divider === true ? [{ kind: 'divider' }] : []
        if ('heading' in row) {
          const text = clean(row.heading)
          return text ? [{ kind: 'heading', text }] : []
        }
        const label = clean(row.label)
        const value = tidy(cleanInline(row.value))
        if (!label && !value) return []
        return [
          {
            kind: 'row',
            label,
            value,
            tone: row.tone === undefined ? undefined : part.toneOf(row.tone),
            mono: row.mono === true,
            href: row.href === undefined ? undefined : web(row.href, 'summary link'),
            total: row.total === true,
          },
        ]
      })
      return list.length > 0 ? keep(part.summary(list, { stacked: summaryOptions.stacked === true })) : none
    },

    steps(items) {
      const list = items
        .map((step): part.Step => ({
          title: clean(step?.title),
          note: clean(step?.note),
          state: step?.state === 'done' || step?.state === 'now' ? step.state : 'todo',
        }))
        .filter((step) => step.title !== '')
      return list.length > 0 ? keep(part.steps(b.theme, list, { done: say.stepDone, now: say.stepNow })) : none
    },

    highlight(label, value, highlightOptions = {}) {
      const shown = tidy(cleanInline(value))
      if (!shown) return none
      return keep(part.highlight(clean(label), shown, { note: clean(highlightOptions.note), mono: highlightOptions.mono === true, tone: part.toneOf(highlightOptions.tone ?? 'info') }))
    },

    quote(content, quoteOptions = {}) {
      const block = line(content)
      return block.html ? keep(part.quote(b.theme, block, clean(quoteOptions.who))) : none
    },

    bullets(items) {
      const list = items.map(line).filter((block) => block.html !== '')
      return list.length > 0 ? keep(part.bullets(b.theme, list)) : none
    },

    divider() {
      return keep(part.divider())
    },

    link(label, url) {
      const href = web(url, 'link address')
      return keep(part.link(clean(label) || href, href), true)
    },

    links(items) {
      const list = items.map((item) => {
        const href = web(item?.url, 'link address')
        return { label: clean(item?.label) || href, url: href }
      })
      return list.length > 0 ? keep(part.links(list)) : none
    },

    strong(text, strongOptions = {}) {
      const shown = tidy(cleanInline(text))
      return shown ? keep(part.strong(shown, strongOptions.nowrap === true), true) : none
    },

    help(helpOptions = {}) {
      const lead = part.words(clean(helpOptions.lead) || say.helpLead)
      const reference = clean(helpOptions.reference)
      const mention = reference ? part.sentence(say.helpReference, { reference: part.strong(reference, true) }) : part.EMPTY
      let helpLine: part.Block
      if (b.supportEmail) {
        const email = part.link(b.supportEmail, `mailto:${b.supportEmail}`)
        helpLine = part.sentence(helpOptions.replyable ? say.helpReply : say.helpWrite, { lead, email, reference: mention })
      } else if (helpOptions.replyable) {
        helpLine = part.sentence(say.helpReplyOnly, { lead, reference: mention })
      } else if (b.helpCenterUrl) {
        const url = b.helpCenterUrl[locale]
        helpLine = part.sentence(say.helpVisit, { lead, site: part.link(new URL(url).host, url) })
      } else {
        return none
      }
      return keep(part.help(helpLine))
    },

    fill(stored, data) {
      return fillPlain(stored, data ?? {})
    },

    editable(wording, data, fixed = {}) {
      const out: EmailPart[] = []
      const values = data ?? {}
      out.push(kit.heading(fillPlain(wording?.heading, values)))
      const body = editableBody(wording?.body, values, b.host)
      if (body) out.push(keep(body))
      for (const fact of fixed.facts ?? []) out.push(...bodyPart(fact))
      if (fixed.button) {
        const label = fillPlain(wording?.buttonLabel, values) || clean(fixed.button.label)
        if (label) out.push(kit.button(label, fixed.button.url))
      }
      for (const after of fixed.after ?? []) out.push(...bodyPart(after))
      if (fixed.help !== false) out.push(kit.help(typeof fixed.help === 'object' ? fixed.help : {}))
      return out.filter((made) => made.html !== '')
    },

    render(message) {
      const subject = clean(message.subject)
      const audience: Audience = (AUDIENCES as readonly unknown[]).includes(message.audience) ? (message.audience as Audience) : 'customer'
      const blocks = (message.body ?? []).flatMap(bodyPart)
      const unsubscribeUrl = message.unsubscribeUrl === undefined ? null : web(message.unsubscribeUrl, 'unsubscribe address')
      if (message.unsubscribeOneClick === true && !unsubscribeUrl?.startsWith('https:')) {
        throw new EmailLinkError('unsubscribe address', 'one-click unsubscribe needs an https address')
      }
      // safeUrl refuses white space and control characters, and URL escapes
      // < and >, so the address cannot break out of the header's brackets.
      const headers: Record<string, string> = {}
      if (unsubscribeUrl !== null) headers['List-Unsubscribe'] = `<${unsubscribeUrl}>`
      if (unsubscribeUrl !== null && message.unsubscribeOneClick === true) headers['List-Unsubscribe-Post'] = 'List-Unsubscribe=One-Click'
      const foot = footer({
        company: b.legalName,
        address: b.address,
        helpCenter: b.helpCenterUrl ? { label: say.helpCenter, url: b.helpCenterUrl[locale] } : null,
        supportEmail: b.supportEmail,
        phone: b.phone,
        legal: legalLinks(),
        social: b.social,
        reason: clean(message.reason) || reasonFor(audience, message.optional === true),
        unsubscribe:
          unsubscribeUrl === null
            ? null
            : { ...part.linkSplit(audience === 'marketing' ? say.unsubscribeMarketing : say.unsubscribe), url: unsubscribeUrl },
        gateway: b.gateway,
      })
      const html = frameHtml({
        lang: locale,
        title: subject || b.name,
        preheader: clean(message.preheader),
        theme: b.theme,
        header: {
          logo: b.logo ? { url: b.logo.url, alt: b.name, ...logoSize(b.logo.width, b.logo.height) } : null,
          markUrl: b.logo ? null : b.markUrl,
          name: b.name,
          href: b.url,
          label: clean(message.label),
        },
        body: blocks.map((block) => block.html).join('\n'),
        footer: foot.html,
      })
      return { subject, html, text: plainText([...blocks.map((block) => block.text), `--\n${foot.text}`]), headers }
    },
  }

  /** One item of a body: a part the kit made for the body as it is, anything else as a paragraph of words. */
  function bodyPart(item: EmailContent): EmailPart[] {
    if (item === null || item === undefined || item === false || item === '') return []
    if (isPart(item) && madeParts.get(item) === false) return [item]
    const paragraph = kit.text(item)
    return paragraph.html ? [paragraph] : []
  }

  /** The title a callout of a tone takes when it has none of its own: its tone in a word, or none for a neutral one, which carries no tone. */
  function toneWord(tone: Tone): string {
    if (tone === 'success') return say.toneSuccess
    if (tone === 'info') return say.toneInfo
    if (tone === 'warning') return say.toneWarning
    if (tone === 'danger') return say.toneDanger
    return ''
  }

  function legalLinks(): FooterLink[] {
    const legal: FooterLink[] = []
    if (b.legal.terms) legal.push({ label: say.terms, url: b.legal.terms[locale] })
    if (b.legal.privacy) legal.push({ label: say.privacy, url: b.legal.privacy[locale] })
    if (b.legal.refunds) legal.push({ label: say.refunds, url: b.legal.refunds[locale] })
    return legal
  }

  function reasonFor(audience: Audience, optional: boolean): string {
    const own = b.reasons[audience]?.[locale]
    if (own) return own
    const fill = (template: string) => template.replace('{brand}', () => b.shortName).replace('{host}', () => b.host)
    if (audience === 'marketing') return fill(say.reasonMarketing)
    if (audience === 'staff') return fill(say.reasonStaff)
    if (audience === 'guest') return fill(say.reasonGuest)
    return fill(optional ? say.reasonCustomerOptional : say.reasonCustomer)
  }

  return kit
}

/**
 * A text without the new lines at either end. A loop, not a pattern: \n+$
 * tries every new line in a long run and takes time in the square of it.
 */
function trimNewLines(text: string): string {
  let start = 0
  let end = text.length
  while (start < end && text[start] === '\n') start++
  while (end > start && text[end - 1] === '\n') end--
  return text.slice(start, end)
}

/** Blocks of plain text, one blank line between each, no space at the end of any line, and one new line at the end. */
export function plainText(blocks: readonly string[]): string {
  return (
    blocks
      .map((block) =>
        trimNewLines(
          block
            .split('\n')
            .map((line) => line.trimEnd())
            .join('\n'),
        ),
      )
      .filter((block) => block !== '')
      .join('\n\n')
      .replace(/\n{3,}/g, '\n\n') + '\n'
  )
}
