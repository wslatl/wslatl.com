import { Picture } from '@/platform/components/picture'
import { PartnerAvatar } from '@/components/partners/partner-pictures'
import type { Partner } from '@/data/partners'
import { clientStrip, type StripEntry } from '@/lib/clients'
import { partnerStripAvatar, stripAvatarSize } from '@/lib/partners'
import { words } from '@/i18n/words'

/**
 * A partner has a square picture rather than a wordmark, so the row shows it
 * small and round beside their name, in the same grey as the logos. It loads
 * the picture's small copy (partnerStripAvatar), or shows their initials when
 * they gave none.
 */
function PartnerMark({ partner }: { partner: Partner }) {
  const picture = partnerStripAvatar(partner)
  return (
    <span className="flex items-center gap-2.5 opacity-85 grayscale">
      {picture ? (
        <Picture src={picture} alt="" width={stripAvatarSize} height={stripAvatarSize} className="size-8 rounded-full sm:size-9" />
      ) : (
        <PartnerAvatar name={partner.name} alt="" className="size-8 text-[0.5rem] ring-0 sm:size-9 sm:text-[0.625rem]" />
      )}
      <span className="text-lg font-semibold tracking-tight whitespace-nowrap text-foreground sm:text-xl">{partner.name}</span>
    </span>
  )
}

const entryKey = (entry: StripEntry) => (entry.kind === 'client' ? `client-${entry.client.name}` : `partner-${entry.partner.slug}`)

/**
 * The clients' logos and the partners, in a quiet greyscale row that wraps
 * (the logos' own style is in app/globals.css). Nothing moves.
 */
export function Clients() {
  const t = words('home.clients')
  const strip = clientStrip()
  if (strip.length === 0) return null

  return (
    <section aria-labelledby="clients-heading" className="border-t py-10 text-center">
      <div className="shell">
        <h2 id="clients-heading" className="text-sm font-medium text-muted-foreground">
          {t('heading')}
        </h2>
        <ul className="client-logos mt-7 flex flex-wrap items-center justify-center gap-x-10 gap-y-6">
          {strip.map((entry) => (
            <li key={entryKey(entry)}>
              {entry.kind === 'client' ? (
                <Picture
                  src={entry.client.logo}
                  alt={entry.client.name}
                  width={entry.client.width}
                  height={entry.client.height}
                  className={`${entry.client.heightClass} w-auto`}
                />
              ) : (
                <PartnerMark partner={entry.partner} />
              )}
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
