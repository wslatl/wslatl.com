import Link from 'next/link'
import { useId } from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '../../lib/cn'
import type { IconName } from '../icons'
import { Icon } from './icon'
import { NewTabNote } from './new-tab-note'

/**
 * The admin's buttons: six looks, three sizes (the admin UI spec, 4.7).
 * The public Button (platform/components/button) is untouched, so no public
 * page changes. Colours move on hover and press (transition-control), the
 * focus ring never does. A label never truncates: it wraps, balanced, and
 * the button grows. On a touch screen every size is at least 44px tall.
 *
 * - primary: the one main action of a view.
 * - secondary: every other action that matters. The default.
 * - ghost: toolbars, table rows, Cancel where space is short.
 * - danger: the final button of a destructive action, in its confirm only.
 * - danger-secondary: starting a destructive action, which opens the confirm.
 * - link: a button that sits inside a sentence.
 */
export const buttonVariants = cva(
  'relative inline-flex max-w-full items-center justify-center gap-2 rounded-md border border-transparent text-center font-semibold transition-control select-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring not-aria-disabled:active:translate-y-px disabled:pointer-events-none disabled:opacity-45 data-inactive:cursor-not-allowed data-inactive:opacity-60',
  {
    variants: {
      variant: {
        primary: 'bg-primary text-primary-foreground shadow-primary-highlight not-aria-disabled:hover:bg-primary-hover not-aria-disabled:active:bg-primary-pressed',
        secondary: 'border-input bg-field text-foreground not-aria-disabled:hover:border-muted-foreground not-aria-disabled:hover:bg-accent',
        ghost: 'text-muted-foreground not-aria-disabled:hover:bg-accent not-aria-disabled:hover:text-foreground',
        danger: 'bg-danger-strong text-primary-foreground not-aria-disabled:hover:bg-danger-strong-hover',
        'danger-secondary': 'border-input bg-field text-danger not-aria-disabled:hover:border-danger not-aria-disabled:hover:bg-danger/8',
        link: 'border-0 text-link underline decoration-link/50 underline-offset-2 [font-weight:inherit] not-aria-disabled:hover:decoration-current',
      },
      size: {
        sm: 'min-h-8 px-3 py-1.5 text-[13px]/[18px] pointer-coarse:min-h-11',
        md: 'min-h-10 px-4 py-2 text-sm pointer-coarse:min-h-11',
        lg: 'min-h-12 px-5 py-3 text-base',
      },
    },
    // A link-styled button sits in its sentence: no padding and no height of its own.
    compoundVariants: [{ variant: 'link', className: 'min-h-0 p-0 pointer-coarse:min-h-0' }],
    defaultVariants: { variant: 'secondary', size: 'md' },
  },
)

export type ButtonVariant = NonNullable<VariantProps<typeof buttonVariants>['variant']>

export type ButtonProps = Omit<React.ComponentProps<'button'>, 'children'> & {
  variant?: ButtonVariant
  size?: 'sm' | 'md' | 'lg'
  /** An icon before the label, by its name in the kit's list. */
  icon?: IconName
  /** An icon after the label. */
  iconEnd?: IconName
  /** Working: a spinner takes the leading icon's place, and a second press does nothing. */
  pending?: boolean
  /** The label while pending, such as "Saving". The button keeps the width of the longer label. */
  pendingLabel?: string
  /** Why the button cannot be used now. It looks inactive, stays focusable, and the reason shows beside it. */
  disabledReason?: string
  /** true: as wide as its container. 'phone': as wide as its container under 640px. */
  fullWidth?: boolean | 'phone'
  /** A link that looks like a button. */
  href?: string
  /** With href: opens in a new tab, with the arrow and the spoken note. */
  external?: boolean
  children: React.ReactNode
}

/**
 * A real button, or a link drawn as one when it has an href. type is
 * "button" unless set. While pending, or inactive with a reason, it is
 * aria-disabled rather than disabled, so focus stays where it was and a
 * screen reader still finds it; a press does nothing, and a submit button
 * stops submitting. A native disabled button is only for when the reason is
 * already on screen beside it.
 *
 * Usable on the server and in a client island alike: no hooks but useId.
 */
export function Button({
  variant,
  size,
  icon,
  iconEnd,
  pending = false,
  pendingLabel,
  disabledReason,
  fullWidth = false,
  href,
  external = false,
  className,
  children,
  type: buttonType = 'button',
  onClick,
  ...rest
}: ButtonProps) {
  const reasonId = useId()
  const inactive = Boolean(disabledReason)
  const blocked = pending || inactive
  const classes = cn(buttonVariants({ variant, size }), fullWidth === true && 'w-full', fullWidth === 'phone' && 'w-full sm:w-auto', className)

  const lead = pending ? <Icon name="loader-circle" className="animate-spin" /> : icon ? <Icon name={icon} /> : null
  const end = external ? <Icon name="arrow-up-right" /> : iconEnd ? <Icon name={iconEnd} /> : null
  // Both labels share one cell, so the button is as wide as the longer one
  // and never moves; the one not in use is hidden from everyone.
  const label = pendingLabel ? (
    <span className="grid text-balance">
      <span className={cn('col-start-1 row-start-1', pending && 'invisible')}>{children}</span>
      <span className={cn('col-start-1 row-start-1', !pending && 'invisible')}>{pendingLabel}</span>
    </span>
  ) : (
    <span className="text-balance">{children}</span>
  )
  const content = (
    <>
      {lead}
      {label}
      {end}
      {external && <NewTabNote />}
    </>
  )
  const describedBy = cn(rest['aria-describedby'], inactive && reasonId) || undefined
  const state = {
    'aria-disabled': blocked ? true : rest['aria-disabled'],
    'aria-describedby': describedBy,
    'data-inactive': inactive ? '' : undefined,
  } as const

  let control: React.ReactNode
  if (href !== undefined) {
    const { id, title, lang, 'aria-label': ariaLabel } = rest
    const anchor = { id, title, lang, 'aria-label': ariaLabel, ...state, className: classes }
    if (blocked) {
      // Focusable and announced as a link that cannot be used; it goes nowhere.
      control = (
        // oxlint-disable-next-line jsx-a11y/prefer-tag-over-role -- an <a> without href cannot take focus, and this one must keep it
        <span role="link" tabIndex={0} {...anchor}>
          {content}
        </span>
      )
    } else if (external) {
      control = (
        <a href={href} target="_blank" rel="noopener noreferrer" {...anchor}>
          {content}
        </a>
      )
    } else {
      control = (
        <Link href={href} {...anchor}>
          {content}
        </Link>
      )
    }
  } else {
    control = (
      <button
        // A submit button that is pending or inactive stops submitting.
        type={blocked ? 'button' : buttonType}
        onClick={blocked && onClick ? (event) => event.preventDefault() : onClick}
        {...rest}
        {...state}
        className={classes}
      >
        {content}
      </button>
    )
  }
  if (!inactive) return control
  return (
    <span className="inline-flex max-w-full flex-wrap items-center gap-x-3 gap-y-1">
      {control}
      <span id={reasonId} className="text-[13px]/[18px] text-pretty text-muted-foreground">
        {disabledReason}
      </span>
    </span>
  )
}
