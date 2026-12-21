import { siteConfig } from '@/config/site'
import { footerColumns } from '@/data/footer'
import type { Locale } from '@/i18n/config'
import { localizedLegalPages } from '@/i18n/content'
import type { Translator } from '@/i18n/words'
import type { SiteFooterProps } from '@/platform/components/footer-body'

// Every page is static, so this is the year the site was built. Read here
// rather than while rendering, which keeps the render itself free of the clock.
const copyrightYear = new Date().getFullYear()

/**
 * What both footers share: the columns, the lockup and the bottom line. Kept
 * apart from footer.tsx, whose about block holds client islands (the
 * scrambled email and the share card), so the 404 can draw the rest
 * (static-footer.tsx) without them.
 */
export function footerParts(locale: Locale, t: Translator): Omit<SiteFooterProps, 'about'> {
  return {
    columns: footerColumns(t, locale, localizedLegalPages()),
    newTabLabel: t('header.newTab'),
    lockupLabel: siteConfig.brand,
    legal: t('footer.rights', { year: String(copyrightYear), company: siteConfig.legal.companyName }),
  }
}

/** The sentence under the lockup, with the slogan in English in every language, and the other business the company runs. */
export function FooterBlurb({ t }: { t: Translator }) {
  return (
    <>
      <p className="text-sm leading-relaxed text-muted-foreground">
        {t('footer.blurb', { location: siteConfig.location })} <span lang="en">{siteConfig.slogan}</span>
      </p>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t('footer.operates')}</p>
    </>
  )
}
