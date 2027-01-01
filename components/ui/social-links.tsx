import { shortLinks, type ShortLinkName } from '@/config/links'
import type { Translator } from '@/i18n/words'
import { PlainLink } from '@/platform/components/plain-link'

const networks: [name: string, link: ShortLinkName][] = [
  ['TikTok', 'tiktok'],
  ['YouTube', 'youtube'],
  ['X', 'x'],
]

/** Our social media profiles, as plain links: no widgets, and nothing loads from a network until its link is opened. */
export function SocialLinks({ t, className }: { t: Translator; className?: string }) {
  return (
    <div className={className ? `flex flex-wrap gap-x-4 gap-y-2 text-sm ${className}` : 'flex flex-wrap gap-x-4 gap-y-2 text-sm'}>
      <p className="text-muted-foreground">{t('footer.followUs')}</p>
      <ul className="flex flex-wrap gap-x-4 gap-y-2">
        {networks.map(([name, link]) => (
          <li key={link}>
            <PlainLink href={shortLinks[link].path} external newTab={t('header.newTab')} className="text-foreground underline underline-offset-[3px] hover:text-link">
              {name}
            </PlainLink>
          </li>
        ))}
      </ul>
    </div>
  )
}
