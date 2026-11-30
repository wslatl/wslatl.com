import Link from 'next/link'
import { cn } from '../../lib/cn'
import { contentText } from '../server/page-language'
import { cardFrame } from './control'
import { Icon } from './icon'
import { space } from './space'
import { type } from './type'

// The one surface for grouping, shared with the islands that draw a card of their own (control.ts).
export { cardFrame }

const paddings = { none: '', sm: 'p-4', md: space.card } as const

export type CardProps = {
  as?: 'div' | 'section' | 'article' | 'li'
  /** The card's title. With href, it is the card's one link. */
  title?: string
  headingLevel?: 2 | 3 | 4
  /** Where the whole card leads: an Overview tile, a release. */
  href?: string
  /** With href: off the admin, in a new tab. */
  external?: boolean
  /** Words a screen reader hears after the title, when the title alone is vague: "Open the delivery log". */
  linkContext?: string
  /** md: 16px, and 24px from a 560px card. sm: 16px. none: for a table or a list that reaches the edges. */
  padding?: 'none' | 'sm' | 'md'
  tone?: 'default' | 'danger'
  className?: string
  children?: React.ReactNode
}

/**
 * A card (the admin UI spec, 4.4). Cards group content; they are no
 * decoration, and never sit inside another card. One that leads somewhere
 * has its title as its only link: the link's ::after covers the card, the
 * card's edge turns to the control edge on hover, and the card draws the
 * focus ring while its link has focus (admin.css). Anything else that can
 * be used inside it is lifted above the link.
 */
export function Card({ as: Root = 'div', title, headingLevel = 3, href, external = false, linkContext, padding = 'md', tone = 'default', className, children }: CardProps) {
  const { t } = contentText()
  const Heading = `h${headingLevel}` as const
  const linked = href !== undefined && title !== undefined
  const linkClass = 'hover:text-foreground'
  const note = (
    <>
      {linkContext && <span className="sr-only">, {linkContext}</span>}
      {external && <span className="sr-only">{t('newTab')}</span>}
    </>
  )
  const heading =
    title === undefined ? null : (
      <Heading className={cn(type.sectionTitle, 'flex items-center gap-1.5')}>
        {linked ? (
          external ? (
            <a href={href} target="_blank" rel="noopener noreferrer" data-card-link="" className={linkClass}>
              {title}
              {note}
            </a>
          ) : (
            <Link href={href} data-card-link="" className={linkClass}>
              {title}
              {note}
            </Link>
          )
        ) : (
          title
        )}
        {linked && <Icon name={external ? 'arrow-up-right' : 'chevron-right'} className="text-subtle-foreground" />}
      </Heading>
    )
  return (
    <Root
      data-card-linked={linked ? '' : undefined}
      className={cn(
        '@container/card relative',
        cardFrame,
        tone === 'danger' && 'border-danger/40',
        linked && 'card-interactive',
        className,
      )}
    >
      <div className={cn('flex flex-col gap-3', paddings[padding])}>
        {heading}
        {children}
      </div>
    </Root>
  )
}
