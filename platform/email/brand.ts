import { locales, textIn, type Locale, type LocalizedText } from '../i18n/config'
import { TEXT_CONTRAST, contrastRatio } from './contrast'
import { socialProfiles } from '../lib/social'
import { WEB_PROTOCOLS, clean, isEmailAddress, safeUrl } from './text'
import { color } from './tokens'

/**
 * The one brand object each app hands the email kit: who sends the email
 * and how its header and footer read. Everything else (the layout, the
 * parts, the colours of the tones, the dark version) is shared.
 */

/**
 * The shared email pictures, kept once on wslatl.com at stable addresses
 * that every app uses unless its brand says otherwise. Bump the version
 * when a file changes there, so no client shows the old one from its cache.
 */
export const EMAIL_ASSET_VERSION = '20261121'

/** The wide logo for a dark background, supplied at twice its drawn size: 196 by 56, drawn at 98 by 28. */
export const SHARED_LOGO: Readonly<EmailLogo> = Object.freeze({
  url: `https://wslatl.com/email/wslatl-wide-dark.png?v=${EMAIL_ASSET_VERSION}`,
  width: 196,
  height: 56,
})

/** The square mark, transparent, supplied at 64 by 64 and drawn at 32 by 32. */
export const SHARED_MARK_URL = `https://wslatl.com/email/wslatl-mark.png?v=${EMAIL_ASSET_VERSION}`

/** The company's social media profiles with their shared icons: 48 by 48 files, drawn at 24 by 24, in a grey that reads on the light and the dark card. */
export const SHARED_SOCIAL: readonly Readonly<EmailSocial>[] = Object.freeze(
  socialProfiles.map(({ key, name, url }) => Object.freeze({ name, url, iconUrl: `https://wslatl.com/email/social-${key}.png?v=${EMAIL_ASSET_VERSION}` })),
)

/** Who an email is for, which decides the footer's "why you got this" line. */
export const AUDIENCES = ['customer', 'marketing', 'staff', 'guest'] as const

export type Audience = (typeof AUDIENCES)[number]

export interface EmailLogo {
  /** An https address of the picture, reachable by anyone. */
  url: string
  /** The picture's own size in pixels. It is drawn 28 pixels tall, at most 200 wide. */
  width: number
  height: number
}

export interface EmailSocial {
  /** The network's name: the icon's alt text, and the words before the address in the plain text. */
  name: string
  url: string
  /** The square icon, drawn at 24 by 24 pixels. */
  iconUrl: string
}

export interface EmailBrand {
  /** What the header calls the app beside the mark, and the logo's alt text: "WSLATL Status". */
  name: string
  /** The name in running words, such as the footer's reason line: "WSLATL". Defaults to the name without a legal ending such as LLC. */
  shortName?: string
  /** The company's legal name, the footer's first line: "WSLATL LLC". */
  legalName: string
  /** The app's own address: the header logo links to it, the reason line names its host, and edited wording may link to it alone. */
  url: string
  /** The postal address, as one line or as lines, which the footer joins with commas. */
  address?: string | readonly string[]
  /** The phone number, as it should be read. Hidden on a phone's narrow screen, as in billing. */
  phone?: string
  /** The support address: the footer and the help line link to it. */
  supportEmail?: string
  /** The help centre: one address, or one for each language. */
  helpCenterUrl?: LocalizedText
  /** The legal pages the footer links to: one address each, or one for each language. */
  legal?: { terms?: LocalizedText; privacy?: LocalizedText; refunds?: LocalizedText }
  /** The social media profiles the footer links to, as icons: SHARED_SOCIAL for the company's. None unless given. */
  social?: readonly EmailSocial[]
  /**
   * The brand colour and its dark shade, and the header's colour, as
   * #rrggbb. Each must give the words drawn on it 4.5:1 or more: white on
   * the brand colours (the button), and the header's name and label on the
   * header colour. A light brand colour throws an EmailBrandError.
   */
  colors?: { brand?: string; brandDark?: string; header?: string }
  /** The wide logo for the dark header. Defaults to the shared one on wslatl.com. null shows the mark beside the name instead. */
  logo?: EmailLogo | null
  /** The square mark, shown beside the name when there is no logo. Defaults to the shared one on wslatl.com. */
  markUrl?: string
  /** The footer's "why you got this" line for an audience, when the kit's wording does not fit the app. */
  reasons?: Partial<Record<Audience, LocalizedText>>
  /**
   * Whether the footer carries the <!--WSLATL:UNSUBSCRIBE--> comment, which
   * the WSLATL mail gateway fills with its unsubscribe links. On unless set
   * to false, for mail that never passes through the gateway.
   */
  gateway?: boolean
}

/** Raised for a brand the kit cannot draw an email for, such as one with no legal name or a colour that is not #rrggbb. */
export class EmailBrandError extends Error {
  constructor(reason: string) {
    super(`The email brand cannot be used: ${reason}`)
    this.name = 'EmailBrandError'
  }
}

export type Theme = { readonly brand: string; readonly brandDark: string; readonly header: string }

/** The brand, checked and cleaned once, as the frame reads it. */
export interface Brand {
  readonly name: string
  readonly shortName: string
  readonly legalName: string
  readonly url: string
  readonly host: string
  readonly address: string
  readonly phone: string
  readonly supportEmail: string
  readonly helpCenterUrl: Readonly<Record<Locale, string>> | null
  readonly legal: Readonly<Record<'terms' | 'privacy' | 'refunds', Readonly<Record<Locale, string>> | null>>
  readonly social: readonly EmailSocial[]
  readonly theme: Theme
  readonly logo: Readonly<EmailLogo> | null
  readonly markUrl: string
  readonly reasons: Readonly<Partial<Record<Audience, Readonly<Record<Locale, string>>>>>
  readonly gateway: boolean
}

const HEX = /^#[0-9A-Fa-f]{6}$/

/** A legal ending the short name leaves off, as billing's does: "WSLATL LLC" reads "WSLATL" in a sentence. */
const LEGAL_ENDING = /[\s,]+(LLC|L\.L\.C\.|Inc\.?|Ltd\.?|Limited|Corp\.?|GmbH|Pty Ltd)$/i

function hex(value: unknown, fallback: string, what: string): string {
  if (value === undefined) return fallback
  if (typeof value !== 'string' || !HEX.test(value)) throw new EmailBrandError(`the ${what} must be a colour written as #rrggbb`)
  return value
}

/**
 * Refuses a brand colour that the words drawn on it, or in it, cannot be
 * read on: WCAG AA, 4.5:1, for every word an email holds.
 */
function readable(background: string, words: string, what: string, where: string): void {
  const ratio = contrastRatio(background, words)
  if (ratio < TEXT_CONTRAST) {
    throw new EmailBrandError(`the ${what} needs a contrast of at least ${TEXT_CONTRAST}:1 with ${where}, and has ${Math.floor(ratio * 100) / 100}:1`)
  }
}

/**
 * The theme's colours, checked as colours and for contrast: the button's
 * white words on the brand colour (and on its dark shade, under the
 * pointer), which is also the contrast of the brand colour on the white
 * card for the step under way, and the header's name and label on the
 * header colour.
 */
function themeOf(colors: EmailBrand['colors']): Theme {
  const theme = {
    brand: hex(colors?.brand, color.brand, 'brand colour'),
    brandDark: hex(colors?.brandDark, color.brandDark, 'dark brand colour'),
    header: hex(colors?.header, color.header, 'header colour'),
  }
  readable(theme.brand, color.onBrand, 'brand colour', 'the white words on the button and the white card under the step under way')
  readable(theme.brandDark, color.onBrand, 'dark brand colour', 'the white words on the button under the pointer')
  readable(theme.header, color.headerText, 'header colour', "the brand's name in the header")
  readable(theme.header, color.headerMuted, 'header colour', 'the label in the header')
  return Object.freeze(theme)
}

/** Text in each language, from one string or a record of all five. */
function eachLocale(text: LocalizedText | undefined, check: (value: string, locale: Locale) => string): Record<Locale, string> | null {
  if (text === undefined) return null
  if (typeof text !== 'string' && (typeof text !== 'object' || text === null)) throw new EmailBrandError('a localized value must be text, or text for each of the five languages')
  return Object.fromEntries(locales.map((locale) => [locale, check(textIn(text, locale), locale)])) as Record<Locale, string>
}

function webUrl(what: string) {
  return (value: unknown) => safeUrl(value, what, WEB_PROTOCOLS)
}

/** Social media profiles, checked: each with a name, which is all a reader gets when pictures are off. */
export function readSocial(list: readonly EmailSocial[] | undefined, iconProtocols: readonly string[]): readonly EmailSocial[] {
  return (list ?? []).map((item) => {
    const name = clean(item?.name)
    if (!name) throw new EmailBrandError('each social media profile needs the name of its network')
    return { name, url: safeUrl(item.url, 'social media address', WEB_PROTOCOLS), iconUrl: safeUrl(item.iconUrl, 'social media icon', iconProtocols) }
  })
}

function size(value: unknown, what: string): number {
  if (!Number.isInteger(value) || (value as number) < 1 || (value as number) > 4000) throw new EmailBrandError(`the ${what} must be a whole number of pixels`)
  return value as number
}

/**
 * The brand, checked: every address a full https or http one (or an
 * EmailLinkError), every colour #rrggbb and readable with the words drawn
 * on it, a support address that is a plain email address, and a name and
 * legal name that are not empty (or an EmailBrandError). The words are
 * cleaned as every word in an email is.
 */
export function readBrand(brand: EmailBrand): Brand {
  if (typeof brand !== 'object' || brand === null) throw new EmailBrandError('it must be an object')
  const name = clean(brand.name)
  if (!name) throw new EmailBrandError('it needs a name')
  const legalName = clean(brand.legalName)
  if (!legalName) throw new EmailBrandError('it needs the legal name of the company')
  const url = safeUrl(brand.url, 'brand address', WEB_PROTOCOLS)
  const shortName = clean(brand.shortName) || name.replace(LEGAL_ENDING, '').trim() || name
  const address = (typeof brand.address === 'string' ? brand.address.split(/\r\n?|\n/) : (brand.address ?? []))
    .map(clean)
    .filter(Boolean)
    .join(', ')
  if (brand.supportEmail !== undefined && !isEmailAddress(brand.supportEmail)) throw new EmailBrandError('the support address must be a plain email address')
  const logo = brand.logo === undefined ? SHARED_LOGO : brand.logo
  const reasons: Partial<Record<Audience, Record<Locale, string>>> = {}
  for (const audience of AUDIENCES) {
    const reason = eachLocale(brand.reasons?.[audience], (value) => {
      const words = clean(value)
      if (!words) throw new EmailBrandError(`the ${audience} reason is empty`)
      return words
    })
    if (reason) reasons[audience] = reason
  }
  return Object.freeze({
    name,
    shortName,
    legalName,
    url,
    host: new URL(url).host,
    address,
    phone: clean(brand.phone),
    supportEmail: brand.supportEmail ?? '',
    helpCenterUrl: eachLocale(brand.helpCenterUrl, webUrl('help centre address')),
    legal: Object.freeze({
      terms: eachLocale(brand.legal?.terms, webUrl('terms address')),
      privacy: eachLocale(brand.legal?.privacy, webUrl('privacy address')),
      refunds: eachLocale(brand.legal?.refunds, webUrl('refunds address')),
    }),
    social: readSocial(brand.social, WEB_PROTOCOLS),
    theme: themeOf(brand.colors),
    logo:
      logo === null
        ? null
        : Object.freeze({
            url: safeUrl(logo.url, 'logo address', WEB_PROTOCOLS),
            width: size(logo.width, 'logo width'),
            height: size(logo.height, 'logo height'),
          }),
    markUrl: safeUrl(brand.markUrl ?? SHARED_MARK_URL, 'mark address', WEB_PROTOCOLS),
    reasons: Object.freeze(reasons),
    gateway: brand.gateway !== false,
  })
}

/**
 * Checks a brand once, where an app defines it, so a wrong address or
 * colour fails the app's first test instead of a send. Returns it frozen.
 */
export function defineEmailBrand<T extends EmailBrand>(brand: T): Readonly<T> {
  readBrand(brand)
  return Object.freeze({ ...brand })
}
