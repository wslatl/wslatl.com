import type { EmailSocial, Theme } from './brand'
import { escapeHtml as e } from './text'
import { TONES, color, font, separator, size, tone as tones, type Tone } from './tokens'

/**
 * The parts an email's body is built from, drawn as the billing panel draws
 * them: a table where a client needs one, every style inline and read from
 * the tokens, and a wm-* class on each element the frame's phone and dark
 * rules reach. Each part comes with its plain-text form beside its HTML.
 *
 * These take words already cleaned and addresses already checked (create.ts
 * does both) and escape every one of them again as they write it, so no
 * word can leave the element or the attribute it is written in. The only
 * HTML they take whole is a Block another part made.
 */

/** A part of an email: its HTML, and the same as plain text. */
export type Block = { readonly html: string; readonly text: string }

export const EMPTY: Block = Object.freeze({ html: '', text: '' })

/** One of the five tones, or neutral for anything else. */
export function toneOf(value: unknown): Tone {
  return (TONES as readonly unknown[]).includes(value) ? (value as Tone) : 'neutral'
}

/** Words as they are, escaped for HTML. */
export function words(text: string): Block {
  return { html: e(text), text }
}

/** A space under a paragraph: a whole number of pixels within reason, or the usual one. */
function margin(value: unknown, fallback: number): number {
  return Number.isInteger(value) && (value as number) >= 0 && (value as number) <= size.text.maxMargin ? (value as number) : fallback
}

/**
 * A part drawn as a table, with the space under it as the padding of a cell
 * around it: Outlook for Windows draws no margin on a table, so a margin
 * there left the part touching whatever came next. The space above a part
 * is the space under what comes before it, a paragraph's margin or another
 * part's cell, as the margins between them came to in every other client.
 * A few parts also take space above (billing gives them a top margin), the same way.
 */
function spaced(table: string, below: number, above = 0): string {
  return `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">\n<tr>\n<td style="padding:${above}px 0 ${below}px;">\n${table}\n</td>\n</tr>\n</table>`
}

/**
 * Words for a screen reader alone: drawn one pixel wide with nothing
 * showing, never display:none, which would hide them from it too. Outlook
 * for Windows, which draws them anyway, leaves them out.
 */
function forScreenReaders(text: string): string {
  return `<span style="display:inline-block;width:1px;height:1px;overflow:hidden;opacity:0;font-size:1px;line-height:1px;white-space:nowrap;vertical-align:top;mso-hide:all;">${e(text)}</span>`
}

export function heading(text: string): Block {
  const h = size.heading
  return {
    html: `<h1 class="wm-h1" style="margin:${h.margin};font-family:${font.sans};font-size:${h.size}px;line-height:${h.line}px;font-weight:${h.weight};letter-spacing:${h.tracking};color:${color.heading};mso-line-height-rule:exactly;">${e(text)}</h1>`,
    text,
  }
}

export type TextOptions = {
  /** 14 pixels instead of 16, muted unless `muted` says otherwise. */
  small?: boolean
  /** The muted grey instead of the body colour. */
  muted?: boolean
  /** The space under the paragraph, in pixels. 16 unless set. */
  marginBottom?: number
}

export function paragraph(content: Block, options: TextOptions = {}): Block {
  const small = options.small === true
  const muted = typeof options.muted === 'boolean' ? options.muted : small
  const t = small ? size.text.small : size.text.body
  return {
    html: `<p class="${muted ? 'wm-muted' : 'wm-text'}" style="margin:0 0 ${margin(options.marginBottom, size.text.margin)}px;font-family:${font.sans};font-size:${t.size}px;line-height:${t.line}px;color:${muted ? color.muted : color.body};">${content.html}</p>`,
    text: content.text,
  }
}

/**
 * The one thing to do. The colour sits on the cell and on the link, the
 * padding on the link, and Outlook for Windows gets spacers with
 * mso-text-raise so it draws a real button and not a coloured word. On a
 * phone it fills the width.
 */
export function button(theme: Theme, label: string, url: string): Block {
  const b = size.button
  const spacer = (raise: string) => `<!--[if mso]><i style="mso-font-width:${b.msoFontWidth};${raise}letter-spacing:${b.msoSpacer}px;">&#8202;</i><![endif]-->`
  return {
    html: spaced(
      `<table role="presentation" cellpadding="0" cellspacing="0" border="0" class="wm-btn">\n<tr>\n` +
        `<td class="wm-btn-td" align="center" bgcolor="${theme.brand}" style="border-radius:${b.radius}px;background-color:${theme.brand};">\n` +
        `<a href="${e(url)}" target="_blank" class="wm-btn-a" style="display:inline-block;padding:${b.padding};font-family:${font.sans};font-size:${b.size}px;line-height:${b.line}px;font-weight:${b.weight};color:${color.onBrand};text-decoration:none;border-radius:${b.radius}px;background-color:${theme.brand};border:${b.border}px solid ${theme.brand};mso-padding-alt:0;">` +
        spacer(`mso-text-raise:${b.msoRaise};`) +
        `<span style="mso-text-raise:${b.msoTextRaise};">${e(label)}</span>` +
        spacer('') +
        `</a>\n</td>\n</tr>\n</table>`,
      b.space,
      b.top,
    ),
    text: `${label}:\n${url}`,
  }
}

/** The address a button goes to, written out under it, for a reader whose client hides buttons. renderEmail draws it. */
export function address(url: string): Block {
  const a = size.address
  return {
    html: `<p class="wm-muted" style="margin:${a.margin};font-family:${font.sans};font-size:${a.size}px;line-height:${a.line}px;color:${color.muted};word-break:break-all;"><a href="${e(url)}" class="wm-link" style="color:${color.link};text-decoration:underline;">${e(url)}</a></p>`,
    text: url,
  }
}

/** A boxed note in a tone, with a bar down its left side and an optional title. */
export function callout(kind: Tone, content: Block, title: string): Block {
  const t = toneOf(kind)
  const c = tones[t]
  const s = size.callout
  const body = `font-family:${font.sans};font-size:${s.size}px;line-height:${s.line}px;color:${color.body};`
  const titleLine = title
    ? `<p class="wm-callout-title-${t}" style="margin:${s.titleMargin};font-family:${font.sans};font-size:${s.size}px;line-height:${s.line}px;font-weight:${s.titleWeight};color:${c.text};">${e(title)}</p>\n`
    : ''
  return {
    html: spaced(
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="wm-callout wm-callout-${t}" style="background-color:${c.background};border:${s.border}px solid ${c.border};border-left:${s.rule}px solid ${c.text};border-radius:${s.radius}px;border-collapse:separate;">\n<tr>\n` +
        `<td class="wm-text" style="padding:${s.padding};${body}">\n` +
        titleLine +
        `<div class="wm-text" style="${body}">${content.html}</div>\n` +
        `</td>\n</tr>\n</table>`,
      s.space,
    ),
    text: title ? `${title}\n${content.text}` : content.text,
  }
}

/** A small rounded label in a tone, such as Paid or Overdue, above the heading. */
export function pill(label: string, kind: Tone): Block {
  const t = toneOf(kind)
  const c = tones[t]
  const p = size.pill
  return {
    html: spaced(
      `<table role="presentation" cellpadding="0" cellspacing="0" border="0">\n<tr>\n` +
        `<td class="wm-pill wm-pill-${t}" style="background-color:${c.background};border:${p.border}px solid ${c.border};border-radius:${p.radius}px;padding:${p.padding};font-family:${font.sans};font-size:${p.size}px;line-height:${p.line}px;font-weight:${p.weight};color:${c.text};letter-spacing:${p.tracking};white-space:nowrap;">${e(label)}</td>\n` +
        `</tr>\n</table>`,
      p.space,
    ),
    text: label,
  }
}

/** A row of a summary box: a fact, a small heading over the facts below it, or a line between them. */
export type Row =
  | {
      readonly kind: 'row'
      readonly label: string
      readonly value: string
      readonly tone?: Tone
      readonly mono: boolean
      readonly href?: string
      readonly total: boolean
    }
  | { readonly kind: 'heading'; readonly text: string }
  | { readonly kind: 'divider' }

function summaryRow(row: Row, first: boolean, stacked: boolean): string {
  const s = size.summary
  if (row.kind === 'heading') {
    const h = s.heading
    return `<tr>\n<td colspan="2" class="wm-muted" style="padding:${first ? h.paddingFirst : h.padding};font-family:${font.sans};font-size:${h.size}px;line-height:${h.line}px;font-weight:${h.weight};letter-spacing:${h.tracking};text-transform:uppercase;color:${color.muted};">${e(row.text)}</td>\n</tr>`
  }
  if (row.kind === 'divider') {
    const d = s.divider
    return `<tr>\n<td colspan="2" style="padding:${d.padding};"><div class="wm-divider" style="height:${d.height}px;line-height:${d.height}px;font-size:0;background-color:${color.border};">&nbsp;</div></td>\n</tr>`
  }
  // A toned value keeps its colour in the dark version too (the frame's wm-tone-* rules),
  // and a monospace one its face in Outlook for Windows (the wm-mono rule in the frame's mso block).
  const fg = row.tone ? tones[row.tone].text : color.heading
  const mono = row.mono ? ' wm-mono' : ''
  const valueClass = `wm-strong${row.tone ? ` wm-tone-${row.tone}` : ''}${mono}`
  const family = row.mono ? font.mono : font.sans
  const value = row.href ? `<a href="${e(row.href)}" class="wm-link${mono}" style="color:${color.link};text-decoration:underline;">${e(row.value)}</a>` : e(row.value)
  if (stacked) {
    const k = s.stacked
    return (
      `<tr>\n<td colspan="2" style="padding:${k.padding};">\n` +
      `<p class="wm-muted" style="margin:${k.labelMargin};font-family:${font.sans};font-size:${k.labelSize}px;line-height:${k.labelLine}px;color:${color.muted};">${e(row.label)}</p>\n` +
      `<p class="${valueClass}" style="margin:0;font-family:${family};font-size:${k.size}px;line-height:${k.line}px;font-weight:${row.mono ? s.row.monoWeight : s.row.weight};color:${fg};word-break:break-word;">${value}</p>\n` +
      `</td>\n</tr>`
    )
  }
  if (row.total) {
    const t = s.total
    return (
      `<tr>\n<td class="wm-strong" valign="middle" style="padding:${t.labelPadding};font-family:${font.sans};font-size:${t.labelSize}px;line-height:${t.labelLine}px;font-weight:${t.labelWeight};color:${color.heading};width:${s.labelWidth};">${e(row.label)}</td>\n` +
      `<td class="${valueClass}" valign="middle" align="right" style="padding:${t.valuePadding};font-family:${font.sans};text-align:right;font-size:${t.size}px;line-height:${t.line}px;font-weight:${t.weight};color:${fg};white-space:nowrap;">${value}</td>\n</tr>`
    )
  }
  const r = s.row
  return (
    `<tr>\n<td class="wm-muted" valign="top" style="padding:${r.labelPadding};font-family:${font.sans};font-size:${r.size}px;line-height:${r.line}px;color:${color.muted};width:${s.labelWidth};">${e(row.label)}</td>\n` +
    `<td class="${valueClass}" valign="top" align="right" style="padding:${r.valuePadding};font-family:${family};text-align:right;font-size:${r.size}px;line-height:${r.line}px;font-weight:${row.mono ? r.monoWeight : r.weight};color:${fg};word-break:${row.mono ? 'break-all' : 'break-word'};">${value}</td>\n</tr>`
  )
}

/** Facts in a box, label on the left and value on the right, or stacked one under the other. */
export function summary(rows: readonly Row[], options: { stacked?: boolean } = {}): Block {
  const s = size.summary
  const lines: string[] = []
  rows.forEach((row, index) => {
    if (row.kind === 'divider') return
    if (row.kind === 'heading') {
      if (index > 0) lines.push('')
      lines.push(row.text)
      return
    }
    const target = row.href && row.href !== row.value ? ` (${row.href})` : ''
    lines.push(`${row.label}: ${row.value}${target}`)
  })
  return {
    html: spaced(
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="wm-box" style="background-color:${color.surfaceMuted};border:${s.border}px solid ${color.border};border-radius:${s.radius}px;border-collapse:separate;">\n<tr>\n` +
        `<td style="padding:${s.padding};">\n<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">\n` +
        rows.map((row, index) => summaryRow(row, index === 0, options.stacked === true)).join('\n') +
        `\n</table>\n</td>\n</tr>\n</table>`,
      s.space,
      s.top,
    ),
    text: lines.join('\n'),
  }
}

export type Step = { readonly title: string; readonly note: string; readonly state: 'done' | 'now' | 'todo' }

/**
 * Numbered steps: a tick for each one done, a ring in the brand colour for
 * the one under way. Which is which is said in words too, after the title,
 * for a screen reader (the tick and the colour say nothing to it), as the
 * text version writes it.
 */
export function steps(theme: Theme, items: readonly Step[], stateWords: { done: string; now: string }): Block {
  const s = size.steps
  const last = items.length - 1
  const stateOf = (step: Step) => (step.state === 'done' ? ` (${stateWords.done})` : step.state === 'now' ? ` (${stateWords.now})` : '')
  const rows = items.map((step, index) => {
    const pad = index === last ? 0 : s.gap
    const done = step.state === 'done'
    const now = step.state === 'now'
    const lit = done || now
    const ring = s.ring
    const state = stateOf(step)
    const circle = done
      ? `<td aria-hidden="true" width="${s.done.size}" height="${s.done.size}" align="center" valign="middle" style="width:${s.done.size}px;height:${s.done.size}px;border-radius:${s.done.radius}px;background-color:${tones.success.text};font-family:${font.sans};font-size:${s.done.font}px;line-height:${s.done.line}px;font-weight:${s.done.weight};color:${color.onBrand};">&#10003;</td>`
      : `<td width="${ring.size}" height="${ring.size}" align="center" valign="middle" class="${now ? 'wm-step-now' : 'wm-step-todo'}" style="width:${ring.size}px;height:${ring.size}px;border-radius:${ring.radius}px;background-color:${color.surface};border:${ring.border}px solid ${now ? theme.brand : color.border};font-family:${font.sans};font-size:${ring.font}px;line-height:${ring.line}px;font-weight:${now ? ring.nowWeight : ring.todoWeight};color:${now ? theme.brand : color.muted};">${index + 1}</td>`
    const note = step.note
      ? `\n<p class="wm-muted" style="margin:${s.note.margin};font-family:${font.sans};font-size:${s.note.size}px;line-height:${s.note.line}px;color:${now ? theme.brand : color.muted};${now ? `font-weight:${s.note.nowWeight};` : ''}">${e(step.note)}</p>`
      : ''
    return (
      `<tr>\n<td width="${s.column}" valign="top" style="width:${s.column}px;padding:0 0 ${pad}px;">\n` +
      `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>\n${circle}\n</tr></table>\n</td>\n` +
      `<td valign="top" style="padding:${s.titleTop}px 0 ${pad}px;font-family:${font.sans};">\n` +
      `<p class="${lit ? 'wm-strong' : 'wm-muted'}" style="margin:0;font-family:${font.sans};font-size:${s.title.size}px;line-height:${s.title.line}px;font-weight:${lit ? s.title.weight : s.title.todoWeight};color:${lit ? color.heading : color.muted};">${e(step.title)}${state ? forScreenReaders(state) : ''}</p>` +
      `${note}\n</td>\n</tr>`
    )
  })
  const text = items.map((step, index) => `${index + 1}. ${step.title}${stateOf(step)}${step.note ? `\n   ${step.note}` : ''}`)
  return {
    html: spaced(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">\n${rows.join('\n')}\n</table>`, s.space),
    text: text.join('\n'),
  }
}

/** One value to stand out, such as an amount due, or a code set large in the monospace face. */
export function highlight(label: string, value: string, options: { note?: string; mono?: boolean; tone?: Tone } = {}): Block {
  const t = toneOf(options.tone ?? 'info')
  const c = tones[t]
  const h = size.highlight
  const mono = options.mono === true
  const note = options.note ?? ''
  const top = label
    ? `<p class="wm-callout-title-${t}" style="margin:${h.label.margin};font-family:${font.sans};font-size:${h.label.size}px;line-height:${h.label.line}px;font-weight:${h.label.weight};letter-spacing:${h.label.tracking};text-transform:uppercase;color:${c.text};">${e(label)}</p>\n`
    : ''
  const shape = mono ? `font-family:${font.mono};font-size:${h.code.size}px;line-height:${h.code.line}px;` : `font-family:${font.sans};font-size:${h.value.size}px;line-height:${h.value.line}px;`
  const shown = mono ? `    ${value}` : value
  return {
    html: spaced(
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="wm-highlight wm-highlight-${t}" style="background-color:${c.background};border:${h.border}px solid ${c.border};border-radius:${h.radius}px;border-collapse:separate;">\n<tr>\n` +
        `<td style="padding:${h.padding};">\n` +
        top +
        `<p class="wm-strong${mono ? ' wm-mono' : ''}" style="margin:${note ? h.value.marginWithNote : h.value.margin};${shape}font-weight:${h.value.weight};color:${color.heading};${mono ? `letter-spacing:${h.code.tracking};` : ''}word-break:break-word;">${e(value)}</p>\n` +
        (note ? `<p class="wm-muted" style="margin:0;font-family:${font.sans};font-size:${h.note.size}px;line-height:${h.note.line}px;color:${color.muted};">${e(note)}</p>\n` : '') +
        `</td>\n</tr>\n</table>`,
      h.space,
      h.top,
    ),
    text: [label && !mono ? `${label}: ${value}` : label, label && !mono ? '' : shown, note].filter(Boolean).join('\n'),
  }
}

/** Someone's words set apart, such as a reply to a ticket, with a bar in the brand colour. */
export function quote(theme: Theme, content: Block, who: string): Block {
  const q = size.quote
  return {
    html: spaced(
      `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" class="wm-box" style="background-color:${color.surfaceMuted};border:${q.border}px solid ${color.border};border-left:${q.rule}px solid ${theme.brand};border-radius:${q.radius}px;border-collapse:separate;">\n<tr>\n` +
        `<td style="padding:${q.padding};">\n` +
        (who ? `<p class="wm-muted" style="margin:${q.who.margin};font-family:${font.sans};font-size:${q.who.size}px;line-height:${q.who.line}px;font-weight:${q.who.weight};color:${color.muted};">${e(who)}</p>\n` : '') +
        `<div class="wm-text" style="margin:0;font-family:${font.sans};font-size:${q.text.size}px;line-height:${q.text.line}px;color:${color.body};word-break:break-word;">${content.html}</div>\n` +
        `</td>\n</tr>\n</table>`,
      q.space,
    ),
    text: `${who ? `${who}\n` : ''}> ${content.text}`,
  }
}

/** A list with a bullet in the brand colour before each item. */
export function bullets(theme: Theme, items: readonly Block[]): Block {
  const b = size.bullets
  const rows = items.map(
    (item) =>
      `<tr>\n<td width="${b.column}" valign="top" style="width:${b.column}px;padding:${b.gap};font-family:${font.sans};font-size:${b.mark.size}px;line-height:${b.mark.line}px;color:${theme.brand};">&bull;</td>\n` +
      `<td valign="top" class="wm-text" style="padding:${b.gap};font-family:${font.sans};font-size:${b.text.size}px;line-height:${b.text.line}px;color:${color.body};">${item.html}</td>\n</tr>`,
  )
  return {
    html: spaced(`<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">\n${rows.join('\n')}\n</table>`, b.space),
    text: items.map((item) => `- ${item.text}`).join('\n'),
  }
}

/** A thin line between two sections of the body, with the space under it in its own cell. */
export function divider(): Block {
  const d = size.divider
  return {
    html: `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">\n<tr>\n<td style="padding:0 0 ${d.space}px;"><div class="wm-divider" style="height:${d.height}px;line-height:${d.height}px;font-size:0;background-color:${color.border};">&nbsp;</div></td>\n</tr>\n</table>`,
    text: '',
  }
}

/** The bar between two links on one line: in the light grey a separator takes, and hidden from screen readers, which read the links one after the other. */
export function separatorHtml(bar: string): string {
  return `<span class="wm-sep" aria-hidden="true" style="color:${color.separator};">${bar}</span>`
}

/** A link as plain text: its words then the address, or the address alone when the words are the address. */
export function linkText(label: string, url: string): string {
  if (url === `mailto:${label}`) return label
  if (!label || label === url) return url
  return `${label} (${url})`
}

/** A link inside a line of text. */
export function link(label: string, url: string, nowrap = false): Block {
  return {
    html: `<a href="${e(url)}" class="wm-link" style="color:${color.link};text-decoration:underline;font-weight:${size.link.weight};${nowrap ? 'white-space:nowrap;' : ''}">${e(label)}</a>`,
    text: linkText(label, url),
  }
}

/**
 * A row of links, such as Pay now | See the invoice | Billing settings. Each
 * link stays whole, and a line may break after a bar. In the text, each is
 * on a line of its own.
 */
export function links(items: readonly { label: string; url: string }[]): Block {
  const l = size.links
  const between = separatorHtml(separator.links)
  return {
    html: `<p class="wm-muted" style="margin:${l.margin};font-family:${font.sans};font-size:${l.size}px;line-height:${l.line}px;color:${color.muted};">${items.map((item) => link(item.label, item.url, true).html).join(between)}</p>`,
    text: items.map((item) => `${item.label}: ${item.url}`).join('\n'),
  }
}

/** Words in bold inside a line of text. */
export function strong(text: string, nowrap = false): Block {
  return {
    html: `<strong class="wm-strong" style="color:${color.heading};font-weight:${size.strong.weight};${nowrap ? 'white-space:nowrap;' : ''}">${e(text)}</strong>`,
    text,
  }
}

/** The one help line at the end of the body. The footer does not repeat it. */
export function help(line: Block): Block {
  const h = size.help
  return {
    html: `<p class="wm-muted" style="margin:0;font-family:${font.sans};font-size:${h.size}px;line-height:${h.line}px;color:${color.muted};">${line.html}</p>`,
    text: line.text,
  }
}

/** renderEmail's sign-off: the mark, then a name, a role and one direct link. */
export function signOff(input: { name: string; role: string; link: { label: string; url: string }; markUrl?: string; social: readonly EmailSocial[] }): Block {
  const s = size.signOff
  const profiles = social(input.social, s.socialMargin)
  const mark = input.markUrl
    ? `<td valign="top" width="${s.mark + s.gap}" style="width:${s.mark + s.gap}px;padding:0 ${s.gap}px 0 0;"><img src="${e(input.markUrl)}" width="${s.mark}" height="${s.mark}" alt="" style="display:block;width:${s.mark}px;height:${s.mark}px;border:0;outline:none;text-decoration:none;"></td>`
    : ''
  return {
    html:
      `<table role="presentation" cellpadding="0" cellspacing="0" border="0"><tr>${mark}` +
      `<td valign="top" style="font-family:${font.sans};font-size:${s.size}px;line-height:${s.line}px;color:${color.body};">` +
      `<strong class="wm-strong" style="color:${color.heading};font-weight:${size.strong.weight};">${e(input.name)}</strong><br>` +
      `<span class="wm-muted" style="color:${color.muted};">${e(input.role)}</span><br>` +
      `${link(input.link.label, input.link.url).html}${profiles.html}` +
      `</td></tr></table>`,
    text: [input.name, input.role, `${input.link.label}: ${input.link.url}`, profiles.text].filter(Boolean).join('\n'),
  }
}

/** Social media profiles as a row of icons. With pictures off, each shows its network's name; in the text, its name and address. */
export function social(items: readonly EmailSocial[], around: string): Block {
  if (items.length === 0) return EMPTY
  const s = size.social
  const icon = (item: EmailSocial) =>
    `<a href="${e(item.url)}" class="wm-footer-link" style="color:${color.muted};text-decoration:none;"><img src="${e(item.iconUrl)}" width="${s.icon}" height="${s.icon}" alt="${e(item.name)}" style="display:inline-block;height:${s.icon}px;width:auto;border:0;outline:none;text-decoration:none;vertical-align:middle;"></a>`
  return {
    html: `<p class="wm-muted" style="margin:${around};font-family:${font.sans};font-size:${s.size}px;line-height:${s.line}px;color:${color.muted};">${items.map(icon).join('&nbsp; ')}</p>`,
    text: items.map((item) => `${item.name}: ${item.url}`).join('\n'),
  }
}

/**
 * Fills a sentence from the kit's words, such as '{lead} Write to us at
 * {email}.', with parts: the words around them escaped, each part's HTML
 * and text put in its place. A {name} with no part is left out.
 */
export function sentence(template: string, parts: Readonly<Record<string, Block>>): Block {
  let html = ''
  let text = ''
  for (const piece of template.split(/(\{[a-z]+\})/)) {
    const name = /^\{([a-z]+)\}$/.exec(piece)?.[1]
    if (name !== undefined) {
      const part = Object.hasOwn(parts, name) ? parts[name] : EMPTY
      html += part.html
      text += part.text
    } else {
      html += e(piece)
      text += piece
    }
  }
  return { html, text }
}

/** A sentence with one <link>...</link> in it, split around the link's words. */
export function linkSplit(template: string): { before: string; link: string; after: string } {
  const match = /^([^]*?)<link>([^]*?)<\/link>([^]*)$/.exec(template)
  return match ? { before: match[1], link: match[2], after: match[3] } : { before: template, link: '', after: '' }
}
