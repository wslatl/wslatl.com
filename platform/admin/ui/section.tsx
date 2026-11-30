import { useId } from 'react'
import { cn } from '../../lib/cn'
import { cardFrame } from './card'
import { Icon } from './icon'
import { tones } from './tone'
import { type } from './type'

export type SectionProps = {
  /** The anchor a settings page's section list links to. */
  id?: string
  title?: string
  headingLevel?: 2 | 3
  /** One or two sentences under the title. */
  description?: React.ReactNode
  /** A Badge or StatusBadge beside the title: "Working", "Not set up". */
  status?: React.ReactNode
  /** Beside the title from a 560px section, under the description below it: "Add webhook", a TestButton. */
  actions?: React.ReactNode
  /** A row of links, or a form's own buttons outside settings, over a rule. */
  footer?: React.ReactNode
  /** card: on a card, the default. plain: no frame, for content straight on the page. */
  variant?: 'card' | 'plain'
  /**
   * danger: the danger zone, always last on its page, with its edge and
   * title in the danger tone. warning: something the page needs that is
   * missing, with the warning icon before its title.
   */
  tone?: 'default' | 'warning' | 'danger'
  /** No padding around the body: a Table or a list that reaches the card's edges. */
  flush?: boolean
  className?: string
  children?: React.ReactNode
}

/**
 * A titled part of a page (the admin UI spec, 4.3), usually on a card. A
 * region named by its title: a <section> with aria-labelledby. The header
 * is the title (16/24, 600) with its status after it and the description
 * under it, and the actions at the right once the section is 560px wide;
 * 20px down to the body. Rendered on the server.
 */
export function Section({
  id,
  title,
  headingLevel = 2,
  description,
  status,
  actions,
  footer,
  variant = 'card',
  tone = 'default',
  flush = false,
  className,
  children,
}: SectionProps) {
  const madeId = useId()
  const titleId = id ? `${id}-title` : `${madeId}-title`
  const Heading = headingLevel === 3 ? 'h3' : 'h2'
  const card = variant === 'card'
  const hasHeader = title !== undefined || description !== undefined || actions !== undefined || status !== undefined
  const toneText = tone === 'danger' ? tones.danger.text : tone === 'warning' ? tones.warning.text : undefined
  return (
    <section
      id={id}
      aria-labelledby={title === undefined ? undefined : titleId}
      data-tone={tone === 'default' ? undefined : tone}
      className={cn('@container/section scroll-mt-20', card && cardFrame, card && tone !== 'default' && tones[tone].edge, className)}
    >
      {hasHeader && (
        <div
          className={cn(
            'flex flex-col gap-3 @min-[35rem]/section:flex-row @min-[35rem]/section:items-start @min-[35rem]/section:justify-between',
            card && 'px-4 pt-4 @min-[35rem]/section:px-6 @min-[35rem]/section:pt-6',
          )}
        >
          <div className="min-w-0 flex-1">
            {(title !== undefined || status !== undefined) && (
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                {title !== undefined && (
                  <Heading id={titleId} className={cn(type.sectionTitle, 'flex items-start gap-2', toneText)}>
                    {tone !== 'default' && <Icon name={tones[tone].icon} className="mt-1" />}
                    <span className="min-w-0">{title}</span>
                  </Heading>
                )}
                {status}
              </div>
            )}
            {description !== undefined && <div className={cn(type.description, title !== undefined && 'mt-1')}>{description}</div>}
          </div>
          {actions !== undefined && <div className="flex shrink-0 flex-wrap items-center gap-2 print:hidden">{actions}</div>}
        </div>
      )}
      {children !== undefined && (
        <div
          className={cn(
            card && !flush && 'p-4 @min-[35rem]/section:p-6',
            card && !flush && hasHeader && 'pt-5 @min-[35rem]/section:pt-5',
            card && flush && (hasHeader ? 'mt-5' : 'overflow-hidden rounded-card'),
            !card && hasHeader && 'mt-5',
          )}
        >
          {children}
        </div>
      )}
      {footer !== undefined && (
        <div className={cn('flex flex-wrap items-center gap-x-4 gap-y-2 border-t', card ? 'px-4 py-3 @min-[35rem]/section:px-6' : 'mt-5 pt-3')}>{footer}</div>
      )}
    </section>
  )
}
