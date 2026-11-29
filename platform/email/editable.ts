import type { Block } from './parts'
import { linkText } from './parts'
import { WEB_PROTOCOLS, clean, cleanLines, escapeHtml as e, safeUrl } from './text'
import { color, font, size } from './tokens'

/**
 * Wording an admin edits, made safe to send, as the billing panel's
 * EmailTemplateRenderer does it. The stored text is never compiled or run:
 *
 * - `{{ placeholder }}` is replaced by a plain search, with a value from the
 *   data the message was given, escaped. A name the data does not have
 *   renders empty, and so does one the reader would see glued into an
 *   address the admin typed (https://example.com/?u={{ resetUrl }}), so no
 *   editor can send a reader's link or code to a site of their choosing.
 *   What decides it is the wording as the reader gets it, in the HTML and
 *   in the text, not as it was typed: a tag the kit drops or rebuilds, an
 *   entity, a quote or a bracket does not part a placeholder from an
 *   address, since a mail client's autolinker reads straight through them.
 * - The body is split on blank lines into paragraphs; a single new line is a
 *   line break. Of HTML, only <strong>, <b>, <em>, <i>, <br> and
 *   <a href="..."> are kept, rebuilt by the kit with nothing of the admin's
 *   but the address, and a link is kept only when it goes to the app's own
 *   host. Anything else that looks like a tag is shown as the text it is.
 * - The heading and the button's label are plain text, escaped once.
 * - The button's address, and the facts the email exists to deliver, come
 *   from the message itself and are never part of the wording.
 * - Wording is read up to MAX_WORDING_LENGTH characters, and every step
 *   takes time in step with its length, so no wording can hold up the
 *   emails it is used in.
 */

/** The values a message offers its wording, by name. A name with dots reads inside an object: {{ invoice.number }}. */
export type EmailData = Readonly<Record<string, unknown>>

/**
 * The longest stored wording the kit reads, in characters: a body, a
 * heading, a button label, a subject or a preheader. Anything after it is
 * left out. An app's editor should refuse longer wording when it is saved.
 */
export const MAX_WORDING_LENGTH = 20_000

const PLACEHOLDER = /\{\{\s*([a-zA-Z_][a-zA-Z0-9_.]*)\s*\}\}/g

/** Names that would read the language's own machinery instead of the data. */
const NOT_DATA = new Set(['__proto__', 'prototype', 'constructor'])

/** A placeholder's value as one line of plain text: a string, a finite number or a bigint. Anything else, or nothing, is empty. */
export function valueOf(data: EmailData, name: string): string {
  let value: unknown = data
  for (const key of name.split('.')) {
    if (!key || NOT_DATA.has(key) || typeof value !== 'object' || value === null || Array.isArray(value) || !Object.hasOwn(value, key)) return ''
    value = (value as Record<string, unknown>)[key]
  }
  if (typeof value === 'string') return clean(value)
  if (typeof value === 'number') return Number.isFinite(value) ? String(value) : ''
  if (typeof value === 'bigint') return value.toString()
  return ''
}

/**
 * While wording is judged, each placeholder is drawn as a mark: a character
 * from the private-use area, one for each placeholder in turn, which no
 * wording keeps (readStored takes them out). MAX_WORDING_LENGTH lets no
 * wording hold more placeholders than there are marks; one past them would
 * render empty.
 */
const FIRST_MARK = 0xe000
const MARK_COUNT = 0xf8ff - FIRST_MARK + 1
const MARKS = /[\ue000-\uf8ff]/g
const HAS_MARK = /[\ue000-\uf8ff]/

const markOf = (index: number) => (index < MARK_COUNT ? String.fromCharCode(FIRST_MARK + index) : '')

/** Stored wording as the kit reads it: text, cut to MAX_WORDING_LENGTH, with no private-use character in it. */
function readStored(value: unknown): string {
  if (typeof value !== 'string') return ''
  let text = value.length > MAX_WORDING_LENGTH ? value.slice(0, MAX_WORDING_LENGTH) : value
  // A cut through a character written as two halves would leave the first half.
  if (/[\ud800-\udbff]$/.test(text)) text = text.slice(0, -1)
  return text.replace(MARKS, '')
}

/**
 * What makes a word an address, read with each placeholder as x: a scheme,
 * mailto:, an @, www. or // where an address starts, a host name anywhere
 * in it (example.com, x.evil.example), or an IP address.
 */
const ADDRESS = [/:\/\//, /mailto:/i, /@/, /(?:^|[^\p{L}\p{N}])(?:www\.|\/\/)/iu, /[\p{L}\p{N}-]\.\p{L}{2,}/u, /\d{1,3}(?:\.\d{1,3}){3}/]

/** The dots a browser reads as the dot in a host name. */
const HOST_DOTS = /[\u3002\uff0e\uff61]/g

/**
 * Adds to `glued` each placeholder the reader would see as part of an
 * address, in wording drawn with each placeholder as its mark: one whose
 * word (what lies between white space around it) reads as an address, or
 * that has a dot right beside it, so its value would become part of a host
 * name. Each word is read once, so this takes time in step with the length.
 */
function findGlued(drawn: string, glued: Set<number>): void {
  for (const word of drawn.split(/\s+/)) {
    if (!HAS_MARK.test(word)) continue
    const seen = word.replace(MARKS, 'x').replace(HOST_DOTS, '.')
    const address = ADDRESS.some((pattern) => pattern.test(seen))
    for (const match of word.matchAll(MARKS)) {
      const at = match.index ?? 0
      if (address || seen[at - 1] === '.' || /^\.[\p{L}\p{N}]/u.test(seen.slice(at + 1, at + 4))) glued.add(match[0].charCodeAt(0) - FIRST_MARK)
    }
  }
}

/** Stored plain text, such as a subject, a preheader, a heading or a button label, with its placeholders filled: one clean line, not escaped. */
export function fillPlain(stored: unknown, data: EmailData): string {
  const text = clean(readStored(stored))
  const names: string[] = []
  const drawn = text.replace(PLACEHOLDER, (_match: string, name: string) => markOf(names.push(name) - 1))
  const glued = new Set<number>()
  findGlued(drawn, glued)
  return clean(
    drawn.replace(MARKS, (mark: string) => {
      const index = mark.charCodeAt(0) - FIRST_MARK
      return glued.has(index) ? '' : valueOf(data, names[index])
    }),
  )
}

/** The tags the body keeps, and placeholders, as the body is read. Everything between them is text. */
const TOKEN = /<(\/?)(strong|b|em|i)\s*>|<br\s*\/?>|<a\s+href\s*=\s*("[^"<>]*"|'[^'<>]*')\s*>|<\/a\s*>|\{\{\s*[a-zA-Z_][a-zA-Z0-9_.]*\s*\}\}/gi

const ENTITIES: Readonly<Record<string, string>> = Object.freeze({ amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", '#39': "'", nbsp: ' ' })

/**
 * The few entities an admin might type, such as &amp;, read as the
 * characters they stand for. The result is escaped again as it is written,
 * so &lt;b&gt; shows as the text <b>, never as a tag.
 */
function decodeEntities(value: string): string {
  return value.replace(/&(amp|lt|gt|quot|apos|#39|nbsp);/g, (_match: string, name: string) => ENTITIES[name])
}

/** A typed address, kept only when it is a full web address on the app's own host. Its placeholders are always left out. */
function ownAddress(raw: string, host: string): string | null {
  const typed = decodeEntities(raw.slice(1, -1)).replace(PLACEHOLDER, '')
  try {
    const url = safeUrl(typed, 'link in the wording', WEB_PROTOCOLS)
    return new URL(url).host === host ? url : null
  } catch {
    return null
  }
}

type Open = { kind: 'strong' | 'em' | 'a' | 'dropped'; url?: string; textFrom?: number }

/**
 * One paragraph drawn: its tags rebuilt, its text escaped, each placeholder
 * as `fill` gives it, in turn. `text` is the plain-text version, where a
 * link is written out with its address; `seen` is what the HTML shows,
 * where a link shows its words alone.
 */
function draw(source: string, host: string, fill: (index: number, name: string) => string): { html: string; text: string; seen: string } {
  let html = ''
  let text = ''
  let seen = ''
  let placeholders = 0
  const open: Open[] = []
  const writeText = (words: string) => {
    html += e(words).replace(/\n/g, '<br>\n')
    text += words
    seen += words
  }
  const writeTyped = (typed: string) => writeText(decodeEntities(typed))
  const close = (entry: Open) => {
    if (entry.kind === 'strong') html += '</strong>'
    else if (entry.kind === 'em') html += '</em>'
    else if (entry.kind === 'a') {
      html += '</a>'
      const label = text.slice(entry.textFrom ?? text.length).trim()
      const written = linkText(label, entry.url ?? '')
      text = text.slice(0, entry.textFrom) + written
    }
  }
  const closeTo = (kind: Open['kind'] | 'anchor'): boolean => {
    const index = open.findLastIndex((entry) => (kind === 'anchor' ? entry.kind === 'a' || entry.kind === 'dropped' : entry.kind === kind))
    if (index === -1) return false
    for (const entry of open.splice(index).toReversed()) close(entry)
    return true
  }
  let at = 0
  for (const match of source.matchAll(TOKEN)) {
    const index = match.index ?? 0
    writeTyped(source.slice(at, index))
    at = index + match[0].length
    const token = match[0]
    if (token.startsWith('{{')) {
      writeText(fill(placeholders++, token.slice(2, -2).trim()))
    } else if (match[2]) {
      const kind = /^(strong|b)$/i.test(match[2]) ? 'strong' : 'em'
      if (match[1] === '/') {
        if (!closeTo(kind)) writeText(token)
      } else {
        html += kind === 'strong' ? `<strong class="wm-strong" style="color:${color.heading};font-weight:${size.strong.weight};">` : '<em>'
        open.push({ kind })
      }
    } else if (/^<br/i.test(token)) {
      html += '<br>\n'
      text += '\n'
      seen += '\n'
    } else if (match[3] !== undefined) {
      if (open.some((entry) => entry.kind === 'a' || entry.kind === 'dropped')) {
        writeText(token)
        continue
      }
      const url = ownAddress(match[3], host)
      if (url) {
        html += `<a href="${e(url)}" class="wm-link" style="color:${color.link};text-decoration:underline;font-weight:${size.link.weight};">`
        open.push({ kind: 'a', url, textFrom: text.length })
      } else {
        open.push({ kind: 'dropped' })
      }
    } else if (!closeTo('anchor')) {
      writeText(token)
    }
  }
  writeTyped(source.slice(at))
  for (const entry of open.splice(0).toReversed()) close(entry)
  return { html, text: text.trim(), seen }
}

/**
 * One paragraph of the body: drawn once with each placeholder as its mark,
 * to find the ones glued into an address in the text or in what the HTML
 * shows, then again with the values, those left empty.
 */
function paragraphOf(source: string, data: EmailData, host: string): Block {
  const marked = draw(source, host, markOf)
  const glued = new Set<number>()
  findGlued(marked.text, glued)
  findGlued(marked.seen, glued)
  const { html, text } = draw(source, host, (index, name) => (glued.has(index) || index >= MARK_COUNT ? '' : valueOf(data, name)))
  return { html, text }
}

/**
 * The body's paragraphs, in a block with the body's type, or nothing when
 * the wording has no words once its placeholders are filled.
 */
export function editableBody(stored: unknown, data: EmailData, host: string): Block | null {
  const paragraphs = cleanLines(readStored(stored))
    .split(/\n{2,}/)
    .map((source) => paragraphOf(source, data, host))
    .filter((paragraph) => paragraph.text !== '')
  if (paragraphs.length === 0) return null
  const t = size.text.body
  return {
    html:
      `<div class="wm-text" style="font-family:${font.sans};font-size:${t.size}px;line-height:${t.line}px;color:${color.body};">\n` +
      paragraphs.map((paragraph) => `<p style="margin:0 0 ${size.text.margin}px;">${paragraph.html}</p>`).join('\n') +
      `\n</div>`,
    text: paragraphs.map((paragraph) => paragraph.text).join('\n\n'),
  }
}
