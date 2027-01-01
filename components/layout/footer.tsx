import { ShareSiteAd } from '@/components/share/ads'
import { Email } from '@/components/ui/email'
import { words } from '@/i18n/words'
import { getLocale } from '@/i18n/locale'
import { SiteFooter } from '@/platform/components/site-footer'
import { CopyrightLine } from './copyright-line'
import { FooterBlurb, footerParts } from './footer-parts'

/** The kit's footer, with this site's columns, its about block and its bottom line. The 404 draws static-footer.tsx. */
export function Footer() {
  const locale = getLocale()
  const t = words()
  const { legal, ...parts } = footerParts(locale, t)

  return (
    <SiteFooter
      {...parts}
      legal={<CopyrightLine text={legal} />}
      about={
        <>
          <FooterBlurb t={t} />
          <p className="mt-4 text-sm">
            <Email name="support" className="text-foreground hover:text-link" />
          </p>
          <p className="mt-5 text-sm text-muted-foreground">{t('share.shareOurAdHint')}</p>
          <ShareSiteAd size="sm" className="mt-2" />
        </>
      }
    />
  )
}
