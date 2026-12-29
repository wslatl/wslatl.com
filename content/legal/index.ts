import type { ReactNode } from 'react'
import type { LegalDocumentKey } from '@/config/site'
import type { Locale } from '@/i18n/config'
import AbuseContent from './abuse'
import AcceptableUseContent from './acceptable-use'
import AccountCreditContent from './account-credit'
import BackupsContent from './backups'
import DmcaContent from './dmca'
import PrivacyContent from './privacy'
import RefundContent from './refund'
import SlaContent from './sla'
import SubprocessorsContent from './subprocessors'
import SupporterTermsContent from './supporter-terms'
import TermsContent from './terms'
import EsAbuse from './es/abuse'
import EsAcceptableUse from './es/acceptable-use'
import EsAccountCredit from './es/account-credit'
import EsBackups from './es/backups'
import EsDmca from './es/dmca'
import EsPrivacy from './es/privacy'
import EsRefund from './es/refund'
import EsSla from './es/sla'
import EsSubprocessors from './es/subprocessors'
import EsSupporterTerms from './es/supporter-terms'
import EsTerms from './es/terms'
import FrAbuse from './fr/abuse'
import FrAcceptableUse from './fr/acceptable-use'
import FrAccountCredit from './fr/account-credit'
import FrBackups from './fr/backups'
import FrDmca from './fr/dmca'
import FrPrivacy from './fr/privacy'
import FrRefund from './fr/refund'
import FrSla from './fr/sla'
import FrSubprocessors from './fr/subprocessors'
import FrSupporterTerms from './fr/supporter-terms'
import FrTerms from './fr/terms'
import DeAbuse from './de/abuse'
import DeAcceptableUse from './de/acceptable-use'
import DeAccountCredit from './de/account-credit'
import DeBackups from './de/backups'
import DeDmca from './de/dmca'
import DePrivacy from './de/privacy'
import DeRefund from './de/refund'
import DeSla from './de/sla'
import DeSubprocessors from './de/subprocessors'
import DeSupporterTerms from './de/supporter-terms'
import DeTerms from './de/terms'
import PtAbuse from './pt/abuse'
import PtAcceptableUse from './pt/acceptable-use'
import PtAccountCredit from './pt/account-credit'
import PtBackups from './pt/backups'
import PtDmca from './pt/dmca'
import PtPrivacy from './pt/privacy'
import PtRefund from './pt/refund'
import PtSla from './pt/sla'
import PtSubprocessors from './pt/subprocessors'
import PtSupporterTerms from './pt/supporter-terms'
import PtTerms from './pt/terms'

/**
 * A document body: a plain function returning its LegalSection tree. Typed
 * as a function rather than a component, because LegalLayout calls it once
 * and reads its table of contents from the same tree it renders.
 */
export type LegalDocument = () => ReactNode

/** The English body of every document. A missing one is a type error. */
const english: Record<LegalDocumentKey, LegalDocument> = {
  privacy: PrivacyContent,
  terms: TermsContent,
  acceptableUse: AcceptableUseContent,
  abuse: AbuseContent,
  refund: RefundContent,
  sla: SlaContent,
  dmca: DmcaContent,
  accountCredit: AccountCreditContent,
  supporterTerms: SupporterTermsContent,
  subprocessors: SubprocessorsContent,
  backups: BackupsContent,
}

/**
 * Translated documents, registered as they are written. A language with no
 * entry for a document shows the English one, which is the version that
 * applies in any case (see the notice on every translated legal page).
 */
const translations: Partial<Record<Locale, Partial<Record<LegalDocumentKey, LegalDocument>>>> = {
  es: {
    abuse: EsAbuse,
    acceptableUse: EsAcceptableUse,
    accountCredit: EsAccountCredit,
    backups: EsBackups,
    dmca: EsDmca,
    privacy: EsPrivacy,
    refund: EsRefund,
    sla: EsSla,
    subprocessors: EsSubprocessors,
    supporterTerms: EsSupporterTerms,
    terms: EsTerms,
  },
  fr: {
    abuse: FrAbuse,
    acceptableUse: FrAcceptableUse,
    accountCredit: FrAccountCredit,
    backups: FrBackups,
    dmca: FrDmca,
    privacy: FrPrivacy,
    refund: FrRefund,
    sla: FrSla,
    subprocessors: FrSubprocessors,
    supporterTerms: FrSupporterTerms,
    terms: FrTerms,
  },
  de: {
    abuse: DeAbuse,
    acceptableUse: DeAcceptableUse,
    accountCredit: DeAccountCredit,
    backups: DeBackups,
    dmca: DeDmca,
    privacy: DePrivacy,
    refund: DeRefund,
    sla: DeSla,
    subprocessors: DeSubprocessors,
    supporterTerms: DeSupporterTerms,
    terms: DeTerms,
  },
  pt: {
    abuse: PtAbuse,
    acceptableUse: PtAcceptableUse,
    accountCredit: PtAccountCredit,
    backups: PtBackups,
    dmca: PtDmca,
    privacy: PtPrivacy,
    refund: PtRefund,
    sla: PtSla,
    subprocessors: PtSubprocessors,
    supporterTerms: PtSupporterTerms,
    terms: PtTerms,
  },
}

export function legalContent(locale: Locale, key: LegalDocumentKey): LegalDocument {
  return translations[locale]?.[key] ?? english[key]
}

/** True when this language has its own copy of the document. */
export function hasTranslation(locale: Locale, key: LegalDocumentKey): boolean {
  return Boolean(translations[locale]?.[key])
}
