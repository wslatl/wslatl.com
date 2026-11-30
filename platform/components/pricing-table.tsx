import { buttonClass } from './button-styles'
import { SiteLink } from './site-link'
import { cn } from '../lib/cn'

export interface PricingRow {
  /** The plan's name, set in mono. It is the row's header cell. */
  name: string
  /** One value per column in `columns`, as the app formats them ("4", "8 GB"). */
  specs: string[]
  /** The price as the app formats it, currency sign and all. */
  price: string
  /** The plan the pricing data marks popular: the badge, and the filled Order button. */
  popular?: boolean
  /** Where Order goes. */
  href: string
}

export interface PricingTableProps {
  /** The spec columns' headings, between Plan and Price: ["vCPU", "RAM", "Storage"]. */
  columns: string[]
  rows: PricingRow[]
  labels: {
    /** The first column's heading, such as "Plan". */
    plan: string
    /** The price column's heading. */
    price: string
    /** What the price is per, such as "/mo". */
    per: string
    /** The button's word, such as "Order". A screen reader hears the plan's name after it. */
    order: string
    /** The popular badge's word, in the page's language. */
    popular: string
  }
  /** What a screen reader hears after an Order link that opens a new tab. */
  newTabLabel: string
  /** The table's name, for a screen reader: "Budget VPS plans". Not drawn. */
  caption: string
  className?: string
}

/**
 * A plan table in a card. On a phone the table scrolls sideways inside the
 * card, not the page. The plan's name is the row's header cell, the popular
 * row has the badge and the filled Order button, and the others have
 * outline ones. The kit holds no plans, prices or words. The scroll box is
 * the kit's wrapper for a wide table (README, "Wide tables"): the width the
 * table needs is on the inner box, so a grid item cannot grow to it.
 */
/**
 * The width the table needs before it scrolls, by its number of spec columns:
 * the plan, the specs, the price and Order side by side, with a Popular badge
 * on the plan. Written out whole so Tailwind sees each class.
 */
const minWidth: Record<number, string> = {
  0: 'min-w-[26rem]',
  1: 'min-w-[30rem]',
  2: 'min-w-[34rem]',
  3: 'min-w-[38rem]',
  4: 'min-w-[44rem]',
  5: 'min-w-[50rem]',
}

export function PricingTable({ columns, rows, labels, newTabLabel, caption, className }: PricingTableProps) {
  const head = 'h-11 border-b bg-secondary px-5 text-left text-[13px] font-medium text-muted-foreground'
  const cell = 'h-14 px-5 border-b group-last/row:border-b-0'
  return (
    // A scroll area a keyboard can reach, as WCAG asks of one that may overflow.
    // oxlint-disable-next-line jsx-a11y/no-noninteractive-tabindex -- the table's own scroll area
    <section className={cn('card max-w-full min-w-0 overflow-x-auto', className)} tabIndex={0} aria-label={caption}>
      <div className={minWidth[Math.min(columns.length, 5)] ?? minWidth[5]}>
        <table className="w-full border-collapse text-[15px] tabular-nums">
          <caption className="sr-only">{caption}</caption>
          <thead>
            <tr>
              <th scope="col" className={head}>
                {labels.plan}
              </th>
              {columns.map((column) => (
                <th key={column} scope="col" className={head}>
                  {column}
                </th>
              ))}
              <th scope="col" className={cn(head, 'text-right')}>
                {labels.price}
              </th>
              <th scope="col" className={head}>
                <span className="sr-only">{labels.order}</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.name} className="group/row hover:bg-accent">
                <th scope="row" className={cn(cell, 'text-left font-mono text-sm font-semibold whitespace-nowrap')}>
                  {row.name}
                  {row.popular && (
                    <span className="ml-2 inline-flex h-5 items-center rounded-sm bg-primary px-2 font-sans text-[11px] leading-none font-semibold text-primary-foreground">
                      {labels.popular}
                    </span>
                  )}
                </th>
                {row.specs.map((spec, index) => (
                  <td key={columns[index] ?? index} className={cn(cell, 'text-left')}>
                    {spec}
                  </td>
                ))}
                <td className={cn(cell, 'text-right')}>
                  <b className="font-bold">{row.price}</b>
                  <span className="text-[13px] text-muted-foreground">{labels.per}</span>
                </td>
                <td className={cn(cell, 'w-px pl-0 text-right')}>
                  <SiteLink href={row.href} newTab={newTabLabel} className={buttonClass(row.popular ? 'default' : 'outline', 'sm')}>
                    {labels.order}
                    <span className="sr-only"> {row.name}</span>
                  </SiteLink>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
