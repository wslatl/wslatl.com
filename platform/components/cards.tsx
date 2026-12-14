import { ArrowRight, Check, type LucideIcon } from 'lucide-react'
import { cn } from '../lib/cn'
import { perUnit } from './per-unit'
import { SiteLink } from './site-link'

/*
 * The public cards of the design direction (plan-notes/design-direction):
 * one frame, `card` in styles/surfaces.css, and a few shapes on it. The
 * kit holds no words and no data: every label, price and spec comes from
 * the app, in the page's language. Cards never sit inside cards.
 */

export interface CardProps {
  as?: 'div' | 'article' | 'section' | 'li'
  /**
   * A card that leads somewhere: it lifts on hover and takes the focus ring
   * as a whole. Its one link carries the class `card-link`, which covers the
   * card; other buttons and links inside are lifted above it.
   */
  interactive?: boolean
  /** The frame's padding, 20px on a phone and 24px from 640px. Off for a card whose content reaches the edges. */
  padded?: boolean
  className?: string
  children: React.ReactNode
}

/** The one card frame: card colour, a 1px border, 8px corners and the theme's depth. */
export function Card({ as: Root = 'div', interactive = false, padded = true, className, children }: CardProps) {
  return <Root className={cn('card', padded && 'card-pad', interactive && 'card-interactive', className)}>{children}</Root>
}

export interface PlanCardProps {
  /** The plan's name, set in mono. */
  name: string
  /** The price as the app formats it, currency sign and all. Tabular figures. */
  price: string
  /** What the price is per, such as "/mo". */
  per?: string
  /** A line under the price, such as where the plan runs. */
  where?: string
  /** One line each, with a check. */
  specs: string[]
  /**
   * The plan the pricing data marks popular: a 1px primary edge and
   * the badge. Give `badge` with it.
   */
  popular?: boolean
  /** The badge's word, in the page's language ("Popular"). */
  badge?: string
  /** The call to action. Filled for the popular plan, outline for the others, so the buttons line up at the bottom. */
  action: React.ReactNode
  headingLevel?: 2 | 3 | 4
  className?: string
}

/** A plan: name, price, a ruled spec list, and the action at the bottom. */
export function PlanCard({ name, price, per, where, specs, popular = false, badge, action, headingLevel = 3, className }: PlanCardProps) {
  const Heading = `h${headingLevel}` as const
  return (
    <article className={cn('card card-pad flex flex-col', popular && 'card-popular', className)}>
      <div className="flex min-h-6 items-center justify-between gap-2">
        <Heading className="font-mono text-sm font-medium text-muted-foreground">{name}</Heading>
        {popular && badge && (
          <span className="inline-flex h-6 items-center rounded-sm bg-primary px-2 text-xs leading-none font-semibold whitespace-nowrap text-primary-foreground">
            {badge}
          </span>
        )}
      </div>
      <p className="mt-4 flex items-baseline gap-1">
        <span className="text-[2.5rem] leading-none font-bold tracking-[-0.03em] tabular-nums">{price}</span>
        {per && <span className="text-sm text-muted-foreground">{perUnit(per)}</span>}
      </p>
      {where && <p className="mt-2 text-[13px] text-subtle-foreground">{where}</p>}
      <ul className="mt-5 grid gap-2.5 border-t pt-5 text-sm">
        {specs.map((spec) => (
          <li key={spec} className="flex items-center gap-2.5">
            <Check aria-hidden="true" className="size-4 shrink-0 text-link" />
            {spec}
          </li>
        ))}
      </ul>
      <div className="mt-auto pt-6 [&>*]:w-full">{action}</div>
    </article>
  )
}

export interface FeatureCardProps {
  /** An icon above the title, in the icon blue. Decorative: the title says what the feature is. */
  icon?: LucideIcon
  title: string
  /** Muted text under the title. */
  children: React.ReactNode
  headingLevel?: 2 | 3 | 4
  className?: string
}

/** A feature: an optional icon, the title and muted text. No icon tile: the icon stands on the card itself. */
export function FeatureCard({ icon: Icon, title, children, headingLevel = 3, className }: FeatureCardProps) {
  const Heading = `h${headingLevel}` as const
  return (
    <article className={cn('card card-pad', className)}>
      {Icon && <Icon aria-hidden="true" className="mb-4 size-6 text-icon" />}
      <Heading className="t-h3">{title}</Heading>
      <div className="mt-2 text-[15px] text-pretty text-muted-foreground">{children}</div>
    </article>
  )
}

export interface StatCardProps {
  /** 13px, muted. */
  label: string
  /** The number as the app formats it. Tabular figures. */
  value: string
  /** A line under the value, such as a period. */
  foot?: string
  className?: string
}

/** A stat: a label, a large tabular value and an optional foot line. */
export function StatCard({ label, value, foot, className }: StatCardProps) {
  return (
    <div className={cn('card flex flex-col gap-1.5 p-4 sm:px-5 sm:pt-[1.125rem] sm:pb-5', className)}>
      <p className="text-[13px]/[1.4] font-medium text-muted-foreground">{label}</p>
      <p className="text-[clamp(1.5rem,3.4vw,2rem)] leading-[1.1] font-bold tracking-[-0.03em] tabular-nums">{value}</p>
      {foot && <p className="text-[13px] text-subtle-foreground">{foot}</p>}
    </div>
  )
}

export interface LinkArrowProps {
  href: string
  /** What a screen reader hears after a link that opens a new tab. */
  newTabLabel: string
  /** Treat as off-site although it is not an absolute URL. */
  external?: boolean
  /** Give `card-link` to the one link of an interactive card, so the whole card is the target. */
  className?: string
  children: React.ReactNode
}

/** A card's way onward: semibold link blue, an arrow that moves 2px on hover (not with reduced motion), underlined on hover. */
export function LinkArrow({ href, newTabLabel, external, className, children }: LinkArrowProps) {
  return (
    <SiteLink
      href={href}
      newTab={newTabLabel}
      external={external}
      className={cn('group inline-flex items-center gap-1.5 text-sm font-semibold text-link underline-offset-[3px] hover:underline', className)}
    >
      {children}
      <ArrowRight aria-hidden="true" className="size-3.5 motion-safe:transition-transform motion-safe:group-hover:translate-x-0.5" />
    </SiteLink>
  )
}
