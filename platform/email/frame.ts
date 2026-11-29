import type { Theme } from './brand'
import { separatorHtml, type Block } from './parts'
import { escapeHtml as e } from './text'
import { DARK_MEDIA, EMAIL_WIDTH, PHONE_MEDIA, TONES, color, dark, darkTone, font, separator, size } from './tokens'

/**
 * The frame every WSLATL email is drawn in, the billing panel's: a 600px
 * card on a grey canvas, a 4px bar in the brand colour, the dark header with
 * the logo, the white body, and the footer with the company, its contacts,
 * the legal links and why the reader got the email.
 *
 * It is a table layout (role=presentation) with every style inline, and a
 * small style block for what inline styles cannot do: the resets, the phone
 * rules and the dark version.
 */

/** The comment the WSLATL mail gateway replaces with its unsubscribe links. */
export const GATEWAY_PLACEHOLDER = '<!--WSLATL:UNSUBSCRIBE-->'

/**
 * The same email with its dark version always on, for an admin preview:
 * the dark-mode block's media query becomes `@media all`.
 */
export function forceDark(html: string): string {
  return html.replace(DARK_MEDIA, '@media all')
}

/** The frame's style block: the resets, the button's hover, the phone rules and the dark version, aimed at wm-* classes. */
const each = (rule: (t: (typeof TONES)[number]) => string) => TONES.map((t) => `  ${rule(t)}`)

/** The colour of a box's top, right and bottom sides, leaving its left side to a rule of its own. */
const sides = (value: string) => `border-top-color: ${value} !important; border-right-color: ${value} !important; border-bottom-color: ${value} !important;`

export function styleBlock(theme: Theme): string {
  return [
    ':root { color-scheme: light dark; supported-color-schemes: light dark; }',
    'body { margin: 0 !important; padding: 0 !important; width: 100% !important; -webkit-text-size-adjust: 100%; -ms-text-size-adjust: 100%; }',
    'table, td { mso-table-lspace: 0pt; mso-table-rspace: 0pt; }',
    'img { border: 0; outline: none; text-decoration: none; -ms-interpolation-mode: bicubic; }',
    'a[x-apple-data-detectors] { color: inherit !important; text-decoration: none !important; font-size: inherit !important; font-family: inherit !important; font-weight: inherit !important; line-height: inherit !important; }',
    'u + #body a { color: inherit; text-decoration: none; }',
    `.wm-btn-a:hover { background-color: ${theme.brandDark} !important; border-color: ${theme.brandDark} !important; }`,
    `${PHONE_MEDIA} {`,
    `  .wm-gutter { padding: ${size.frame.gutterPhone} !important; }`,
    `  .wm-card { padding: ${size.card.paddingPhone} !important; }`,
    `  .wm-head { padding: ${size.header.paddingPhone} !important; }`,
    `  .wm-foot { padding: ${size.footer.paddingPhone} !important; }`,
    `  .wm-h1 { font-size: ${size.headingPhone.size}px !important; line-height: ${size.headingPhone.line}px !important; }`,
    '  .wm-btn, .wm-btn-td { width: 100% !important; }',
    '  .wm-btn-a { display: block !important; text-align: center !important; }',
    '  .wm-hide-sm { display: none !important; }',
    '}',
    `${DARK_MEDIA} {`,
    `  .wm-canvas { background-color: ${dark.canvas} !important; }`,
    `  .wm-card { background-color: ${dark.card} !important; border-color: ${dark.border} !important; }`,
    `  .wm-foot { background-color: ${dark.footer} !important; border-color: ${dark.border} !important; }`,
    `  .wm-h1, .wm-strong { color: ${dark.heading} !important; }`,
    `  .wm-text { color: ${dark.text} !important; }`,
    `  .wm-muted, .wm-footer-link { color: ${dark.muted} !important; }`,
    `  .wm-sep { color: ${dark.separator} !important; }`,
    `  .wm-box { background-color: ${dark.box} !important; border-color: ${dark.border} !important; }`,
    // A part with a bar down its left side gets its other three sides and
    // its bar set apart: border-color would turn the bar the dim border too.
    `  .wm-quote { background-color: ${dark.box} !important; ${sides(dark.border)} border-left-color: ${theme.brand} !important; }`,
    `  .wm-divider { background-color: ${dark.divider} !important; }`,
    `  .wm-link { color: ${dark.link} !important; }`,
    ...each((t) => `.wm-callout-${t} { background-color: ${darkTone[t].background} !important; ${sides(darkTone[t].border)} border-left-color: ${darkTone[t].text} !important; }`),
    ...each((t) => `.wm-highlight-${t} { background-color: ${darkTone[t].background} !important; border-color: ${darkTone[t].border} !important; }`),
    ...each((t) => `.wm-callout-title-${t} { color: ${darkTone[t].text} !important; }`),
    ...each((t) => `.wm-pill-${t} { background-color: ${darkTone[t].background} !important; border-color: ${darkTone[t].border} !important; color: ${darkTone[t].text} !important; }`),
    `  .wm-step-todo, .wm-step-now { background-color: ${dark.step} !important; }`,
    // The steps' numbers sit on the inside of a step, which is dark now: the
    // brand colour and the light version's grey are too dim on it to read.
    `  .wm-step-now { color: ${dark.heading} !important; }`,
    `  .wm-step-todo { color: ${dark.muted} !important; }`,
    // A toned value (a red "declined", a green "paid") keeps its meaning.
    ...each((t) => `.wm-tone-${t} { color: ${darkTone[t].text} !important; }`),
    '}',
    // Outlook.com's dark mode rewrites colours itself and marks the body with data-ogsc.
    `[data-ogsc] .wm-h1, [data-ogsc] .wm-strong { color: ${dark.heading} !important; }`,
    `[data-ogsc] .wm-text { color: ${dark.text} !important; }`,
    `[data-ogsc] .wm-link { color: ${dark.link} !important; }`,
  ].join('\n')
}

export type FrameHeader = {
  /** The wide logo, at the size it is drawn. Null shows the mark beside the name. */
  logo: { url: string; alt: string; width: number; height: number } | null
  /** The mark, when there is no logo. */
  markUrl: string | null
  /** The brand name beside the mark. */
  name: string
  /** The app's address, which the logo links to. Null for no link. */
  href: string | null
  /** The small uppercase label on the right, such as Billing. */
  label: string
}

export type FrameInput = {
  /** The language tag on the html element, already checked. */
  lang: string
  title: string
  preheader: string
  theme: Theme
  header: FrameHeader
  /** The body's HTML, from the parts. */
  body: string
  /** The footer's HTML. Null leaves the footer out and rounds the card's foot instead. */
  footer: string | null
}

/** Where a logo is drawn: 28 pixels tall and as wide as its shape makes it, unless that is wider than 200. */
export function logoSize(width: number, height: number): { width: number; height: number } {
  const h = size.header
  const wide = Math.round((h.logoHeight * width) / height)
  return wide <= h.logoMaxWidth ? { width: wide, height: h.logoHeight } : { width: h.logoMaxWidth, height: Math.max(1, Math.round((h.logoMaxWidth * height) / width)) }
}

function headerCells(header: FrameHeader): string {
  const h = size.header
  const brandText = `font-family:${font.sans};font-size:${h.name.size}px;font-weight:${h.name.weight};color:${color.headerText};`
  let cells: string
  if (header.logo) {
    const { url, alt, width, height } = header.logo
    const img = `<img src="${e(url)}" width="${width}" height="${height}" alt="${e(alt)}" style="display:block;height:${height}px;width:auto;max-width:${h.logoMaxWidth}px;border:0;outline:none;text-decoration:none;${brandText}">`
    cells = `<td valign="middle">\n${header.href ? `<a href="${e(header.href)}" style="text-decoration:none;">${img}</a>` : img}\n</td>`
  } else {
    const mark = header.markUrl
      ? `<td valign="middle" width="${h.mark + h.markGap}" style="width:${h.mark + h.markGap}px;padding-right:${h.markGap}px;">\n<img src="${e(header.markUrl)}" width="${h.mark}" height="${h.mark}" alt="" style="display:block;width:${h.mark}px;height:${h.mark}px;border:0;border-radius:${h.markRadius}px;outline:none;text-decoration:none;">\n</td>\n`
      : ''
    cells = `${mark}<td valign="middle" style="${brandText}line-height:${h.name.line}px;letter-spacing:${h.name.tracking};">${e(header.name)}</td>`
  }
  if (header.label) {
    cells += `\n<td valign="middle" align="right" style="font-family:${font.sans};font-size:${h.label.size}px;line-height:${h.label.line}px;font-weight:${h.label.weight};color:${color.headerMuted};letter-spacing:${h.label.tracking};text-transform:uppercase;white-space:nowrap;">${e(header.label)}</td>`
  }
  return cells
}

/** The whole email around a body. */
export function frameHtml(input: FrameInput): string {
  const { theme } = input
  const f = size.frame
  const border = `${f.border}px solid ${color.border}`
  const preheader = input.preheader
    ? `<div class="wm-preheader" style="display:none;font-size:1px;line-height:1px;max-height:0;max-width:0;opacity:0;overflow:hidden;mso-hide:all;color:${color.canvas};">${e(input.preheader)}${'&#847;&zwnj;&nbsp;'.repeat(size.preheader.filler)}</div>\n`
    : ''
  // With no footer, the card itself closes the box: its own bottom border and rounded corners.
  const cardFoot = input.footer === null ? `border-bottom:${border};border-radius:0 0 ${f.radius}px ${f.radius}px;` : ''
  const footRow =
    input.footer === null
      ? ''
      : `<tr>\n<td class="wm-foot" bgcolor="${color.surfaceMuted}" style="background-color:${color.surfaceMuted};padding:${size.footer.padding};border:${border};border-radius:0 0 ${f.radius}px ${f.radius}px;">\n${input.footer}\n</td>\n</tr>\n`
  return (
    `<!DOCTYPE html>\n` +
    `<html lang="${e(input.lang)}" dir="ltr" xmlns="http://www.w3.org/1999/xhtml" xmlns:v="urn:schemas-microsoft-com:vml" xmlns:o="urn:schemas-microsoft-com:office:office">\n` +
    `<head>\n` +
    `<meta charset="utf-8">\n` +
    `<meta name="viewport" content="width=device-width, initial-scale=1">\n` +
    `<meta http-equiv="X-UA-Compatible" content="IE=edge">\n` +
    `<meta name="x-apple-disable-message-reformatting">\n` +
    `<meta name="format-detection" content="telephone=no, date=no, address=no, email=no, url=no">\n` +
    `<meta name="color-scheme" content="light dark">\n` +
    `<meta name="supported-color-schemes" content="light dark">\n` +
    // An email is for its reader. A copy served as a page (an admin's preview,
    // a web version) stays out of search results, and no crawler follows its
    // links, which can be a reader's own: a reset, a sign-in, an unsubscribe.
    `<meta name="robots" content="noindex, nofollow">\n` +
    `<title>${e(input.title)}</title>\n` +
    `<!--[if mso]>\n` +
    `<noscript><xml><o:OfficeDocumentSettings><o:AllowPNG/><o:PixelsPerInch>96</o:PixelsPerInch></o:OfficeDocumentSettings></xml></noscript>\n` +
    // Outlook for Windows is made to use Segoe UI everywhere, except codes and
    // IDs (wm-mono), which stay monospace so 0 and O, 1 and l stay apart.
    `<style>body, table, td, p, a, h1, span, div { font-family: ${font.outlook} !important; } .wm-h1 { mso-line-height-rule: exactly; } .wm-mono { font-family: ${font.outlookMono} !important; }</style>\n` +
    `<![endif]-->\n` +
    `<style>\n${styleBlock(theme)}\n</style>\n` +
    `</head>\n` +
    `<body id="body" class="wm-canvas" style="margin:0;padding:0;background-color:${color.canvas};word-spacing:normal;">\n` +
    preheader +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="wm-canvas" bgcolor="${color.canvas}" style="background-color:${color.canvas};width:100%;">\n` +
    `<tr>\n<td align="center" class="wm-gutter" style="padding:${f.gutter};">\n` +
    `<!--[if mso]><table role="presentation" width="${EMAIL_WIDTH}" align="center" cellpadding="0" cellspacing="0" border="0"><tr><td><![endif]-->\n` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:${EMAIL_WIDTH}px;margin:0 auto;">\n` +
    `<tr>\n<td height="${f.brandBar}" style="height:${f.brandBar}px;line-height:${f.brandBar}px;font-size:0;background-color:${theme.brand};background-image:linear-gradient(90deg,${theme.brand} 0%,${theme.brandDark} 100%);border-radius:${f.radius}px ${f.radius}px 0 0;mso-line-height-rule:exactly;">&nbsp;</td>\n</tr>\n` +
    `<tr>\n<td class="wm-head" bgcolor="${theme.header}" style="background-color:${theme.header};padding:${size.header.padding};border-left:${f.border}px solid ${color.headerBorder};border-right:${f.border}px solid ${color.headerBorder};">\n` +
    `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">\n<tr>\n${headerCells(input.header)}\n</tr>\n</table>\n` +
    `</td>\n</tr>\n` +
    `<tr>\n<td class="wm-card" bgcolor="${color.surface}" style="background-color:${color.surface};padding:${size.card.padding};border-left:${border};border-right:${border};${cardFoot}">\n` +
    `${input.body}\n` +
    `</td>\n</tr>\n` +
    footRow +
    `</table>\n` +
    `<!--[if mso]></td></tr></table><![endif]-->\n` +
    `</td>\n</tr>\n</table>\n` +
    `</body>\n` +
    `</html>\n`
  )
}

export type FooterLink = { readonly label: string; readonly url: string }

export type FooterInput = {
  company: string
  address: string
  helpCenter: FooterLink | null
  supportEmail: string
  phone: string
  legal: readonly FooterLink[]
  reason: string
  /** The unsubscribe line: the words before the link, the link's words, the words after it, and its address. */
  unsubscribe: { before: string; link: string; after: string; url: string } | null
  gateway: boolean
}

const footText = () => `font-family:${font.sans};font-size:${size.footer.text.size}px;line-height:${size.footer.text.line}px;color:${color.muted};`
// The small print is 11px, so it takes the muted grey, which reads at 4.5:1 on the footer, light and dark.
const footSmall = () => `font-family:${font.sans};font-size:${size.footer.small.size}px;line-height:${size.footer.small.line}px;color:${color.muted};`
const footLink = (link: FooterLink) => `<a href="${e(link.url)}" class="wm-footer-link" style="color:${color.muted};text-decoration:underline;">${e(link.label)}</a>`
const footSeparator = () => separatorHtml(separator.footer)
const gatewayLine = () => `<p class="wm-muted" style="margin:${size.footer.gatewayMargin};${footSmall()}">${GATEWAY_PLACEHOLDER}</p>`

/** The footer: the company, its address and contacts, the legal links, why the reader got the email, and the ways to stop getting it. */
export function footer(input: FooterInput): Block {
  const f = size.footer
  const html: string[] = []
  const text: string[] = []
  html.push(
    `<p class="wm-strong" style="margin:${f.company.margin};font-family:${font.sans};font-size:${f.company.size}px;line-height:${f.company.line}px;font-weight:${f.company.weight};color:${color.heading};">${e(input.company)}</p>`,
  )
  text.push(input.company)
  if (input.address) {
    html.push(`<p class="wm-muted" style="margin:${f.addressMargin};${footText()}">${e(input.address)}</p>`)
    text.push(input.address)
  }
  const contacts: string[] = []
  if (input.helpCenter) {
    contacts.push(footLink(input.helpCenter))
    text.push(`${input.helpCenter.label}: ${input.helpCenter.url}`)
  }
  if (input.supportEmail) {
    contacts.push(footLink({ label: input.supportEmail, url: `mailto:${input.supportEmail}` }))
    text.push(input.supportEmail)
  }
  if (contacts.length > 0 || input.phone) {
    // As in billing, the phone number is left off on a phone's narrow screen.
    const phone = input.phone ? `<span class="wm-hide-sm">${contacts.length > 0 ? footSeparator() : ''}${e(input.phone)}</span>` : ''
    html.push(`<p class="wm-muted" style="margin:${f.contactsMargin};${footText()}">${contacts.join(footSeparator())}${phone}</p>`)
    if (input.phone) text.push(input.phone)
  }
  if (input.legal.length > 0) {
    html.push(`<p class="wm-muted" style="margin:${f.legalMargin};${footText()}">${input.legal.map(footLink).join(footSeparator())}</p>`)
    for (const link of input.legal) text.push(`${link.label}: ${link.url}`)
  }
  html.push(`<p class="wm-muted" style="margin:0;${footSmall()}">${e(input.reason)}</p>`)
  text.push('', input.reason)
  if (input.unsubscribe) {
    const u = input.unsubscribe
    html.push(
      `<p class="wm-muted" style="margin:${f.unsubscribeMargin};${footSmall()}">${e(u.before)}${footLink({ label: u.link, url: u.url })}${e(u.after)}</p>`,
    )
    text.push(`${u.before}${u.link}${u.after}`, u.url)
  }
  // The gateway fills the comment in the HTML, and adds its own unsubscribe
  // lines to the end of the text version, so the text has no place for it.
  if (input.gateway) html.push(gatewayLine())
  return { html: html.join('\n'), text: text.join('\n') }
}

/** renderEmail's footer: its own lines of small print and links, then the gateway's place. */
export function lineFooter(lines: readonly (string | FooterLink)[]): Block {
  const last = lines.length - 1
  const html = lines.map(
    (line, index) =>
      `<p class="wm-muted" style="margin:${index === last ? '0' : size.footer.lineMargin};${footText()}">${typeof line === 'string' ? e(line) : footLink(line)}</p>`,
  )
  return {
    html: [...html, gatewayLine()].join('\n'),
    text: lines.map((line) => (typeof line === 'string' ? line : `${line.label}: ${line.url}`)).join('\n'),
  }
}
