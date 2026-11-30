import type { Locale } from '../i18n/config'

/**
 * The frame's own words, in the five languages: the footer's link names,
 * its "why you got this" lines, the unsubscribe line, the help line, the
 * state of a step and the title of a callout that has none of its own.
 * Everything else in an email is the app's own words.
 *
 * They are kept here as plain text, not in i18n/messages, so the email
 * layout runs anywhere, a mail worker outside Next included, without the
 * server-only messages module. The test in tests/email/words.test.ts holds
 * the five to the same keys and the same {placeholders}, and keeps the
 * dashes and dots the brand never uses out of them.
 *
 * {placeholders} are filled by the frame. In `unsubscribe` and
 * `unsubscribeMarketing`, <link> marks the words that are the link.
 */
export type EmailWords = {
  /** The footer link to the help centre. */
  helpCenter: string
  /** The footer's legal links. */
  terms: string
  privacy: string
  refunds: string
  /** Why a customer got an email about their account, which they cannot turn off. {host} is the app's host. */
  reasonCustomer: string
  /** Why a customer got an email they can choose not to get. */
  reasonCustomerOptional: string
  /** Why someone got marketing email. {brand} is the brand's short name. */
  reasonMarketing: string
  /** Why someone on the team got an email. */
  reasonStaff: string
  /** Why someone with no account got an email, such as a subscriber. */
  reasonGuest: string
  /** The marketing email's unsubscribe line. */
  unsubscribeMarketing: string
  /** Every other email's unsubscribe line. */
  unsubscribe: string
  /** The help line's opening, unless the email gives its own. */
  helpLead: string
  /** The help line with the support address. {lead}, {email} and {reference} are filled in. */
  helpWrite: string
  /** The same, for an email the reader can reply to. */
  helpReply: string
  /** The help line for an email the reader can reply to, when the brand has no support address. */
  helpReplyOnly: string
  /** The help line with only the help centre. {site} is a link to it. */
  helpVisit: string
  /** Added to the help line when the email has a reference, such as an invoice number. */
  helpReference: string
  /** A finished step and the step under way, in the plain-text version and for a screen reader. */
  stepDone: string
  stepNow: string
  /** A callout's title when it has none of its own, so its tone is never told by colour alone. A neutral one has none. */
  toneSuccess: string
  toneInfo: string
  toneWarning: string
  toneDanger: string
}

export const emailWords: Readonly<Record<Locale, Readonly<EmailWords>>> = Object.freeze({
  en: Object.freeze({
    helpCenter: 'Help center',
    terms: 'Terms',
    privacy: 'Privacy',
    refunds: 'Refunds',
    reasonCustomer: 'You are getting this because you have an account at {host}. It is about your account, so we send it even if you turn off other email from us.',
    reasonCustomerOptional: 'You are getting this because you have an account at {host}. You can choose which of these emails you get.',
    reasonMarketing: 'You are getting this because you said yes to news and offers from {brand}.',
    reasonStaff: 'You are getting this because you are on the {brand} team.',
    reasonGuest: 'You are getting this because this email address was given to {brand}.',
    unsubscribeMarketing: '<link>Unsubscribe from marketing email</link>. You will still get invoices, service notices and security email about your account.',
    unsubscribe: '<link>Unsubscribe from these emails</link>.',
    helpLead: 'Questions?',
    helpWrite: '{lead} Write to us at {email}{reference}.',
    helpReply: '{lead} Reply to this email or write to {email}{reference}.',
    helpReplyOnly: '{lead} Reply to this email{reference}.',
    helpVisit: '{lead} Visit {site}.',
    helpReference: ' and mention {reference}',
    stepDone: 'done',
    stepNow: 'in progress',
    toneSuccess: 'Done',
    toneInfo: 'Note',
    toneWarning: 'Warning',
    toneDanger: 'Important',
  }),
  es: Object.freeze({
    helpCenter: 'Centro de ayuda',
    terms: 'Términos',
    privacy: 'Privacidad',
    refunds: 'Reembolsos',
    reasonCustomer: 'Recibes este correo porque tienes una cuenta en {host}. Trata sobre tu cuenta, así que te lo enviamos aunque desactives el resto de nuestros correos.',
    reasonCustomerOptional: 'Recibes este correo porque tienes una cuenta en {host}. Puedes elegir cuáles de estos correos recibes.',
    reasonMarketing: 'Recibes este correo porque aceptaste recibir noticias y ofertas de {brand}.',
    reasonStaff: 'Recibes este correo porque formas parte del equipo de {brand}.',
    reasonGuest: 'Recibes este correo porque esta dirección de correo se le dio a {brand}.',
    unsubscribeMarketing: '<link>Darse de baja del correo de marketing</link>. Seguirás recibiendo facturas, avisos del servicio y correos de seguridad sobre tu cuenta.',
    unsubscribe: '<link>Darse de baja de estos correos</link>.',
    helpLead: '¿Preguntas?',
    helpWrite: '{lead} Escríbenos a {email}{reference}.',
    helpReply: '{lead} Responde a este correo o escríbenos a {email}{reference}.',
    helpReplyOnly: '{lead} Responde a este correo{reference}.',
    helpVisit: '{lead} Visita {site}.',
    helpReference: ' e indica {reference}',
    stepDone: 'hecho',
    stepNow: 'en curso',
    toneSuccess: 'Hecho',
    toneInfo: 'Nota',
    toneWarning: 'Atención',
    toneDanger: 'Importante',
  }),
  fr: Object.freeze({
    helpCenter: "Centre d'aide",
    terms: 'Conditions',
    privacy: 'Confidentialité',
    refunds: 'Remboursements',
    reasonCustomer: "Vous recevez ce message parce que vous avez un compte sur {host}. Il concerne votre compte, nous l'envoyons donc même si vous désactivez nos autres e-mails.",
    reasonCustomerOptional: 'Vous recevez ce message parce que vous avez un compte sur {host}. Vous pouvez choisir lesquels de ces e-mails vous recevez.',
    reasonMarketing: 'Vous recevez ce message parce que vous avez accepté de recevoir les actualités et les offres de {brand}.',
    reasonStaff: "Vous recevez ce message parce que vous faites partie de l'équipe {brand}.",
    reasonGuest: 'Vous recevez ce message parce que cette adresse e-mail a été communiquée à {brand}.',
    unsubscribeMarketing: '<link>Se désabonner des e-mails marketing</link>. Vous recevrez toujours les factures, les avis de service et les e-mails de sécurité concernant votre compte.',
    unsubscribe: '<link>Se désabonner de ces e-mails</link>.',
    helpLead: 'Des questions ?',
    helpWrite: '{lead} Écrivez-nous à {email}{reference}.',
    helpReply: '{lead} Répondez à cet e-mail ou écrivez-nous à {email}{reference}.',
    helpReplyOnly: '{lead} Répondez à cet e-mail{reference}.',
    helpVisit: '{lead} Consultez {site}.',
    helpReference: ' en indiquant {reference}',
    stepDone: 'terminé',
    stepNow: 'en cours',
    toneSuccess: 'Terminé',
    toneInfo: 'À noter',
    toneWarning: 'Attention',
    toneDanger: 'Important',
  }),
  de: Object.freeze({
    helpCenter: 'Hilfe-Center',
    terms: 'AGB',
    privacy: 'Datenschutz',
    refunds: 'Erstattungen',
    reasonCustomer: 'Du bekommst diese E-Mail, weil du ein Konto bei {host} hast. Sie betrifft dein Konto, deshalb senden wir sie auch dann, wenn du andere E-Mails von uns abbestellst.',
    reasonCustomerOptional: 'Du bekommst diese E-Mail, weil du ein Konto bei {host} hast. Du kannst auswählen, welche dieser E-Mails du bekommst.',
    reasonMarketing: 'Du bekommst diese E-Mail, weil du Neuigkeiten und Angeboten von {brand} zugestimmt hast.',
    reasonStaff: 'Du bekommst diese E-Mail, weil du zum Team von {brand} gehörst.',
    reasonGuest: 'Du bekommst diese E-Mail, weil diese E-Mail-Adresse bei {brand} angegeben wurde.',
    unsubscribeMarketing: '<link>Marketing-E-Mails abbestellen</link>. Rechnungen, Servicehinweise und Sicherheits-E-Mails zu deinem Konto bekommst du weiterhin.',
    unsubscribe: '<link>Diese E-Mails abbestellen</link>.',
    helpLead: 'Fragen?',
    helpWrite: '{lead} Schreib uns an {email}{reference}.',
    helpReply: '{lead} Antworte auf diese E-Mail oder schreib uns an {email}{reference}.',
    helpReplyOnly: '{lead} Antworte auf diese E-Mail{reference}.',
    helpVisit: '{lead} Schau auf {site} vorbei.',
    helpReference: ' und nenne {reference}',
    stepDone: 'erledigt',
    stepNow: 'läuft',
    toneSuccess: 'Erledigt',
    toneInfo: 'Hinweis',
    toneWarning: 'Achtung',
    toneDanger: 'Wichtig',
  }),
  pt: Object.freeze({
    helpCenter: 'Central de ajuda',
    terms: 'Termos',
    privacy: 'Privacidade',
    refunds: 'Reembolsos',
    reasonCustomer: 'Você está recebendo este e-mail porque tem uma conta em {host}. Ele é sobre a sua conta, então enviamos mesmo que você desative os nossos outros e-mails.',
    reasonCustomerOptional: 'Você está recebendo este e-mail porque tem uma conta em {host}. Você pode escolher quais destes e-mails quer receber.',
    reasonMarketing: 'Você está recebendo este e-mail porque aceitou receber novidades e ofertas de {brand}.',
    reasonStaff: 'Você está recebendo este e-mail porque faz parte da equipe de {brand}.',
    reasonGuest: 'Você está recebendo este e-mail porque este endereço de e-mail foi informado a {brand}.',
    unsubscribeMarketing: '<link>Cancelar a inscrição nos e-mails de marketing</link>. Você continuará recebendo faturas, avisos do serviço e e-mails de segurança sobre a sua conta.',
    unsubscribe: '<link>Cancelar a inscrição nestes e-mails</link>.',
    helpLead: 'Dúvidas?',
    helpWrite: '{lead} Escreva para {email}{reference}.',
    helpReply: '{lead} Responda a este e-mail ou escreva para {email}{reference}.',
    helpReplyOnly: '{lead} Responda a este e-mail{reference}.',
    helpVisit: '{lead} Acesse {site}.',
    helpReference: ' e informe {reference}',
    stepDone: 'concluído',
    stepNow: 'em andamento',
    toneSuccess: 'Concluído',
    toneInfo: 'Nota',
    toneWarning: 'Atenção',
    toneDanger: 'Importante',
  }),
} satisfies Record<Locale, EmailWords>)
