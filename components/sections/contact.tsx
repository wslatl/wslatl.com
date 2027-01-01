import { Mail, MessageCircle, MessageSquare, type LucideIcon } from 'lucide-react'
import { Button } from '@/platform/components/button'
import { LinkArrow } from '@/platform/components/cards'
import { sectionHeadingClass } from '@/components/ui/section-header'
import { Email } from '@/components/ui/email'
import { SocialLinks } from '@/components/ui/social-links'
import { siteConfig } from '@/config/site'
import { words } from '@/i18n/words'

export function Contact() {
  const t = words()
  // A way to talk is a link, or for email the address revealed on the page.
  const reachOptions: ({ title: string; description: string; icon: LucideIcon } & ({ cta: string; href: string } | { email: 'support' }))[] = [
    { icon: MessageCircle, title: t('home.contact.options.discord.title'), description: t('home.contact.options.discord.description'), cta: t('home.contact.options.discord.cta'), href: siteConfig.links.discord },
    { icon: MessageSquare, title: t('home.contact.options.billing.title'), description: t('home.contact.options.billing.description'), cta: t('home.contact.options.billing.cta'), href: siteConfig.links.billing },
    { icon: Mail, title: t('home.contact.options.email.title'), description: t('home.contact.options.email.description'), email: 'support' as const },
  ]

  return (
    <section id="contact" aria-labelledby="contact-heading" className="border-t py-18 md:py-24">
      <div className="shell">
        <div className="max-w-176">
          <h2 id="contact-heading" className={sectionHeadingClass}>
            {t('home.contact.heading')}
          </h2>
          <p className="mt-3.5 text-[1.0625rem] leading-relaxed text-muted-foreground">{t('home.contact.body')}</p>
          <Button asChild size="lg" className="mt-8">
            <a href={siteConfig.links.register} target="_blank" rel="noopener noreferrer">
              {t('home.contact.requestAccess')}
              <span className="sr-only">{t('header.newTab')}</span>
            </a>
          </Button>
        </div>

        <h3 className="mt-14 text-[15px] font-semibold">{t('home.contact.preferToTalk')}</h3>
        <ul className="mt-4 grid gap-4 md:grid-cols-3">
          {reachOptions.map(({ icon: Icon, ...option }) => (
            <li key={option.title} className={`card card-pad flex flex-col${'email' in option ? '' : ' card-interactive'}`}>
              <Icon aria-hidden="true" className="size-6 text-icon" />
              <p className="t-h3 mt-4">{option.title}</p>
              <p className="mt-1.5 text-[15px] leading-relaxed text-muted-foreground">{option.description}</p>
              <div className="mt-auto pt-4">
                {'email' in option ? (
                  <Email name={option.email} className="text-sm font-semibold text-link underline underline-offset-[3px]" />
                ) : (
                  // Both are short links (/discord, /billing), which leave the site.
                  <LinkArrow href={option.href} external newTabLabel={t('header.newTab')} className="card-link">
                    {option.cta}
                  </LinkArrow>
                )}
              </div>
            </li>
          ))}
        </ul>
        <SocialLinks t={t} className="mt-6" />
      </div>
    </section>
  )
}
