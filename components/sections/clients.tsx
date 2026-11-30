import Image from 'next/image'
import { clientStrip } from '@/lib/clients'
import { words } from '@/i18n/words'

/**
 * The clients' logos in a quiet, greyscale row (the strip's own style is in
 * app/globals.css). The partners are not in it: they have their own section
 * further down the page.
 */
export function Clients() {
  const t = words('home.clients')
  const clients = clientStrip().flatMap((entry) => (entry.kind === 'client' ? [entry.client] : []))
  if (clients.length === 0) return null

  return (
    <section aria-labelledby="clients-heading" className="border-t py-10 text-center">
      <div className="shell">
        <h2 id="clients-heading" className="text-sm font-medium text-muted-foreground">
          {t('heading')}
        </h2>
        <ul className="client-logos mt-7 flex flex-wrap items-center justify-center gap-x-12 gap-y-6">
          {clients.map((client) => (
            <li key={client.name}>
              <Image
                src={client.logo}
                alt={client.name}
                width={client.width}
                height={client.height}
                className={`${client.heightClass} w-auto`}
              />
            </li>
          ))}
        </ul>
      </div>
    </section>
  )
}
