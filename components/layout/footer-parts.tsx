import { siteConfig } from '@/config/site'
import { SocialLinks } from '@/components/ui/social-links'
import { footerColumns } from '@/data/footer'
import type { Locale } from '@/i18n/config'
import { localizedLegalPages } from '@/i18n/content'
import type { Translator } from '@/i18n/words'
import type { SiteFooterProps } from '@/platform/components/footer-body'

/**
 * What both footers share: the columns, the lockup and the bottom line. Kept
 * apart from footer.tsx, whose about block holds client islands (the
 * scrambled email and the share card), so the 404 can draw the rest
 * (static-footer.tsx) without them.
 */
export function footerParts(locale: Locale, t: Translator): Omit<SiteFooterProps, 'about'> & { legal: string } {
  return {
    columns: footerColumns(t, locale, localizedLegalPages()),
    newTabLabel: t('header.newTab'),
    lockupLabel: siteConfig.brand,
    // Right as it is on a page drawn for each request, the 404 among them; on a static page it is the
    // build's year, which the kit's SiteFooter moves on in the browser.
    legal: t('footer.rights', { year: String(new Date().getFullYear()), company: siteConfig.legal.companyName }),
  }
}

/** The sentence under the lockup, with the slogan in English in every language, the other business the company runs, and our social media. */
export function FooterBlurb({ t }: { t: Translator }) {
  return (
    <>
      <p className="text-sm leading-relaxed text-muted-foreground">
        {t('footer.blurb', { location: siteConfig.location })} <span lang="en">{siteConfig.slogan}</span>
      </p>
      <p className="mt-2 text-sm leading-relaxed text-muted-foreground">{t('footer.operates')}</p>
      <SocialLinks t={t} className="mt-4" />
    </>
  )
}
