// The shared email template: the billing panel's design, for every app.
export {
  createEmail,
  type EditableWording,
  type EmailContent,
  type EmailData,
  type EmailKit,
  type EmailMessage,
  type EmailPart,
  type EmailStep,
  type FixedParts,
  type HelpOptions,
  type RenderedMessage,
  type SummaryRow,
  type TextOptions,
  type WebLink,
} from './create'
export {
  AUDIENCES,
  EMAIL_ASSET_VERSION,
  EmailBrandError,
  SHARED_LOGO,
  SHARED_MARK_URL,
  SHARED_SOCIAL,
  defineEmailBrand,
  type Audience,
  type EmailBrand,
  type EmailLogo,
  type EmailSocial,
} from './brand'
export { MAX_WORDING_LENGTH } from './editable'
export { GATEWAY_PLACEHOLDER, forceDark } from './frame'
export { DARK_MEDIA, TONES, type Tone } from './tokens'
export { emailWords, type EmailWords } from './words'

// renderEmail, as every app has called it, drawn with the same frame.
export { renderEmail, type EmailLink, type EmailParts, type EmailRow, type RenderedEmail } from './layout'
export { EmailLinkError } from './text'
