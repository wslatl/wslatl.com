import { Picture } from '@/platform/components/picture'
import { SectionHeader } from '@/components/ui/section-header'
import { LinkArrow } from '@/platform/components/cards'
import { words } from '@/i18n/words'

/**
 * WSLATL LLC's own other product, on the home page. The logo is the light
 * wordmark the client strip used, so it keeps that strip's grey, inverted in
 * the light theme (client-logos in app/globals.css).
 */
export function AlsoFrom() {
  const t = words('home.alsoFrom')

  return (
    <section id="also-from" aria-labelledby="also-from-heading" className="border-t py-12 md:py-16">
      <div className="shell">
        <SectionHeader id="also-from-heading" title={t('heading')} />
        <div className="mt-8 max-w-160 rounded-2xl border bg-card/30 p-5 sm:p-6">
          <h3 className="client-logos">
            <Picture src="/clients/vulnradar.webp" alt="VulnRadar" width={341} height={66} className="h-6 w-auto sm:h-7" />
          </h3>
          <p className="mt-3 text-[1.0625rem] leading-relaxed text-muted-foreground">{t('vulnradar')}</p>
          <LinkArrow href="https://vulnradar.dev" external newTabLabel={words()('header.newTab')} className="mt-4">
            vulnradar.dev
          </LinkArrow>
        </div>
      </div>
    </section>
  )
}
