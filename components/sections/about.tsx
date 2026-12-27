import { Picture } from '@/platform/components/picture'
import { listOf, words } from '@/i18n/words'
import { localizedTeam } from '@/i18n/content'

export function About() {
  const t = words('home.about')
  const team = localizedTeam()

  return (
    <section id="about" aria-labelledby="about-heading" className="border-t py-18 md:py-24">
      <div className="shell grid gap-8 lg:grid-cols-[24rem_minmax(0,1fr)] lg:items-start lg:gap-16">
        <h2 id="about-heading" className="text-[clamp(1.5rem,2.4vw,1.875rem)] leading-tight font-bold tracking-[-0.025em] text-balance text-foreground">
          {t('heading')}
        </h2>

        <div>
          <div className="space-y-4 text-[1.0625rem] leading-[1.7] text-muted-foreground">
            {listOf('home.about.paragraphs').map((paragraph) => (
              <p key={paragraph}>{paragraph}</p>
            ))}
            <p className="font-medium text-foreground">{t('closing')}</p>
          </div>

          <figure className="mt-8 border-l-2 border-border-strong pl-5">
            <blockquote className="text-lg leading-snug font-medium text-foreground">&ldquo;{t('quote')}&rdquo;</blockquote>
            <figcaption className="mt-3 text-sm text-muted-foreground">{t('quoteAttribution')}</figcaption>
          </figure>

          <h3 className="mt-10 text-sm font-semibold">{t('teamHeading')}</h3>
          <ul className="mt-4 grid gap-6 sm:grid-cols-2">
            {team.map((member) => (
              <li key={member.name} className="flex items-start gap-3.5">
                <Picture
                  src={member.photo}
                  alt=""
                  width={56}
                  height={56}
                  className="size-14 shrink-0 rounded-full border object-cover"
                />
                <div>
                  <p className="font-semibold">{member.name}</p>
                  <p className="text-sm text-muted-foreground">{member.role}</p>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{member.bio}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
