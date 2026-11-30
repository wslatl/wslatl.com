'use client'

import { useId, useRef, useState } from 'react'
import { buttonClass } from './button-styles'

export interface PickerPlan {
  /** Sent as the form's `plan` value when this plan is chosen. */
  id: string
  /** The plan's name, set in mono. */
  name: string
  /** One line of what it has, such as "4 vCPU, 8 GB, 120 GB SSD". */
  spec: string
  /** The price as the app formats it, currency sign and all. */
  price: string
  /** The plan the pricing data marks popular: it gets the badge and is the one chosen first. */
  popular?: boolean
}

export interface PickerTier {
  id: string
  /** For example "Budget". */
  label: string
  /** A few words under it, such as where it runs. */
  detail?: string
  plans: PickerPlan[]
}

export interface PickerProduct {
  id: string
  /** The tab's word, such as "VPS". */
  label: string
  /** A product with one tier shows no tier choice. */
  tiers: PickerTier[]
}

export interface PlanPickerProps {
  /** The products as tabs, each with its tiers and their plans. All of it comes from the app's own pricing data. */
  products: PickerProduct[]
  /** Where the form goes. Give this or `continueHref`. */
  action?: string
  method?: 'get' | 'post'
  /**
   * Continue as a link instead of a form: the chosen `tier` and `plan` are
   * added to this address as query parameters. For an app whose policy keeps
   * `form-action 'self'` while the order page is elsewhere, or behind a
   * redirect: browsers block a form whose submission redirects off the site,
   * and a link is not a form submission.
   */
  continueHref?: string
  labels: {
    /** The form's accessible name, such as "Choose a plan". */
    form: string
    /** The tab list's, such as "Product". */
    products: string
    /** The tier choice's, such as "Hardware". */
    tiers: string
    /** The plan choice's, such as "Plan". */
    plans: string
    /** The popular badge's word, in the page's language. */
    popular: string
    /** The button, with `{plan}` where the chosen plan's name goes: "Continue with {plan}". */
    continue: string
  }
  /** What the total is per, such as "/mo, billed monthly". */
  per: string
  /** A line under the button, such as who reads an application. */
  note?: React.ReactNode
  className?: string
}

const focusRing = 'has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-ring'

/**
 * The hero's plan picker: product tabs, a tier choice, the plans as radio
 * buttons, the chosen plan's price and a button that sends it on. It is a
 * form (`action`, `method`) whose `plan` field is the chosen plan's id, so
 * the order page can read it. The kit holds no plans and no prices.
 *
 * The tabs are a tablist: arrow keys, Home and End move between them and
 * choose as they go. The tiers and plans are native radio groups, so the
 * arrow keys and the focus ring come with them. The first product's plans
 * are in the server's markup, so the form works before the script loads;
 * the other tabs wait for it.
 */
export function PlanPicker({ products, action, method = 'get', continueHref, labels, per, note, className }: PlanPickerProps) {
  const id = useId()
  const [productId, setProductId] = useState(products[0]?.id)
  const [tierId, setTierId] = useState<string>()
  const [planId, setPlanId] = useState<string>()
  const tabs = useRef<(HTMLButtonElement | null)[]>([])

  const product = products.find((p) => p.id === productId) ?? products[0]
  const tier = product?.tiers.find((t) => t.id === tierId) ?? product?.tiers[0]
  const plan = tier?.plans.find((p) => p.id === planId) ?? tier?.plans.find((p) => p.popular) ?? tier?.plans[0]
  if (!product || !tier || !plan) return null

  // The tallest panel any product can show: the tier with the most plans, under a tier choice if any product has one.
  const widest = products.flatMap((p) => p.tiers).reduce((most, t) => (t.plans.length > most.plans.length ? t : most))
  const reserve = { tier: widest, tiers: (products.find((p) => p.tiers.length > 1)?.tiers ?? [widest]) }

  const choose = (index: number) => {
    setProductId(products[index].id)
    setTierId(undefined)
    setPlanId(undefined)
    tabs.current[index]?.focus()
  }
  const onTabKey = (event: React.KeyboardEvent, index: number) => {
    const last = products.length - 1
    const next = { ArrowRight: index === last ? 0 : index + 1, ArrowLeft: index === 0 ? last : index - 1, Home: 0, End: last }[event.key]
    if (next === undefined) return
    event.preventDefault()
    choose(next)
  }

  return (
    <Frame
      {...(continueHref ? { role: 'group' } : { action, method })}
      aria-label={labels.form}
      className={`card overflow-hidden shadow-raised${className ? ` ${className}` : ''}`}
    >
      <div role="tablist" aria-label={labels.products} className="grid border-b" style={{ gridTemplateColumns: `repeat(${products.length}, 1fr)` }}>
        {products.map((p, index) => (
          <button
            key={p.id}
            ref={(node) => {
              tabs.current[index] = node
            }}
            type="button"
            role="tab"
            id={`${id}-tab-${p.id}`}
            aria-selected={p.id === product.id}
            aria-controls={`${id}-panel`}
            tabIndex={p.id === product.id ? 0 : -1}
            onClick={() => choose(index)}
            onKeyDown={(event) => onTabKey(event, index)}
            className="h-[2.875rem] cursor-pointer text-sm font-medium text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-offset-[-2px] aria-selected:font-semibold aria-selected:text-foreground aria-selected:shadow-[inset_0_-2px_0_0_var(--foreground)]"
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* One grid cell holds the live panel and an invisible copy of the tallest one (the most plans, and a tier choice if any product has one), so switching tabs or tiers changes no height. */}
      <div className="grid">
        <div role="tabpanel" id={`${id}-panel`} aria-labelledby={`${id}-tab-${product.id}`} className="col-start-1 row-start-1">
          <Choices
            tiers={product.tiers}
            tier={tier}
            plan={plan}
            labels={labels}
            onTier={(t) => {
              setTierId(t.id)
              setPlanId(undefined)
            }}
            onPlan={(p) => setPlanId(p.id)}
          />
        </div>
        <div aria-hidden="true" data-picker-reserve="" className="pointer-events-none invisible col-start-1 row-start-1 select-none">
          <Choices tiers={reserve.tiers} tier={reserve.tier} plan={reserve.tier.plans[0]} labels={labels} />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-t px-5 py-4">
        <p className="flex items-baseline gap-1.5" aria-live="polite">
          <span className="text-2xl font-bold tracking-[-0.02em] tabular-nums">{plan.price}</span>
          <span className="text-[13px] text-muted-foreground">{per}</span>
        </p>
        {continueHref ? (
          <a href={withChoice(continueHref, tier.id, plan.id)} className={buttonClass('default')}>
            {labels.continue.replace('{plan}', plan.name)}
          </a>
        ) : (
          <button type="submit" className={buttonClass('default')}>
            {labels.continue.replace('{plan}', plan.name)}
          </button>
        )}
      </div>
      {note && <p className="px-5 pb-5 text-[13px]/normal text-subtle-foreground">{note}</p>}
    </Frame>
  )
}

/** A form, or a fieldset grouping the choices when Continue is a link. */
function Frame({ role, children, className, ...rest }: React.ComponentProps<'form'> & { role?: 'group' }) {
  return role ? (
    <fieldset aria-label={rest['aria-label']} className={`m-0 min-w-0 p-0 ${className ?? ''}`}>
      {children}
    </fieldset>
  ) : (
    <form className={className} {...rest}>
      {children}
    </form>
  )
}

/** The address with the chosen tier and plan as query parameters, keeping any it has. */
function withChoice(href: string, tier: string, plan: string) {
  const [path, query = ''] = href.split('?')
  const params = new URLSearchParams(query)
  params.set('tier', tier)
  params.set('plan', plan)
  return `${path}?${params}`
}

/**
 * The tier choice and the plan choice. Without `onTier` and `onPlan` it is
 * the picker's height reserve: the same boxes as plain elements, with no
 * input, so nothing in it can be focused or submitted.
 */
function Choices({
  tiers,
  tier,
  plan,
  labels,
  onTier,
  onPlan,
}: {
  tiers: PickerTier[]
  tier: PickerTier
  plan: PickerPlan
  labels: PlanPickerProps['labels']
  onTier?: (tier: PickerTier) => void
  onPlan?: (plan: PickerPlan) => void
}) {
  const live = Boolean(onTier && onPlan)
  const Group = live ? 'fieldset' : 'div'
  return (
    <>
      {tiers.length > 1 && (
        <Group className="m-0 grid min-w-0 grid-cols-2 gap-2 border-0 px-5 pt-4">
          {live && <legend className="sr-only">{labels.tiers}</legend>}
          {tiers.map((t) => (
            <label
              key={t.id}
              className={`relative block rounded-md border px-3 py-2 text-[13px]/[1.35] text-muted-foreground${live ? ` cursor-pointer has-[:checked]:border-foreground has-[:checked]:bg-secondary ${focusRing}` : ''}`}
            >
              {live && (
                <input type="radio" name="tier" value={t.id} checked={t.id === tier.id} onChange={() => onTier?.(t)} className="absolute opacity-0" />
              )}
              <span className="block text-sm font-semibold text-foreground">{t.label}</span>
              {t.detail}
            </label>
          ))}
        </Group>
      )}

      <Group className="m-0 grid min-w-0 gap-1.5 border-0 px-5 pt-3.5 pb-4">
        {live && <legend className="sr-only">{labels.plans}</legend>}
        {tier.plans.map((p) => (
          <label
            key={p.id}
            className={`grid grid-cols-[auto_minmax(0,1fr)_auto] items-center gap-x-3 gap-y-px rounded-md border px-3 py-2.5${live ? ` cursor-pointer transition-colors hover:border-border-strong has-[:checked]:border-primary ${focusRing}` : ''}`}
          >
            {live ? (
              <input
                type="radio"
                name="plan"
                value={p.id}
                checked={p.id === plan.id}
                onChange={() => onPlan?.(p)}
                className="col-start-1 row-span-2 row-start-1 m-0 size-4 accent-primary"
              />
            ) : (
              <span className="col-start-1 row-span-2 row-start-1 size-4" />
            )}
            <span className="col-start-2 row-start-1 flex items-center gap-2 font-mono text-sm font-semibold">
              {p.name}
              {p.popular && (
                <span className="inline-flex h-5 items-center rounded-sm bg-primary px-2 font-sans text-[11px] leading-none font-semibold whitespace-nowrap text-primary-foreground">
                  {labels.popular}
                </span>
              )}
            </span>
            <span className="col-start-2 row-start-2 text-[13px] text-muted-foreground">{p.spec}</span>
            <span className="col-start-3 row-span-2 row-start-1 text-[15px] font-semibold tabular-nums">{p.price}</span>
          </label>
        ))}
      </Group>
    </>
  )
}
