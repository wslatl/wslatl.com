import { useId } from 'react'
import { cva } from 'class-variance-authority'
import { cn } from '../../lib/cn'
import type { IconName } from '../icons'
import { Icon } from './icon'

const iconButtonVariants = cva(
  // On a touch screen the pseudo-element makes the hit area 44px, while the icon stays its size.
  'relative inline-flex shrink-0 items-center justify-center rounded-md border border-transparent transition-control focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring not-aria-disabled:active:translate-y-px disabled:pointer-events-none disabled:opacity-45 data-inactive:cursor-not-allowed data-inactive:opacity-60 aria-pressed:bg-selected aria-pressed:text-foreground pointer-coarse:after:absolute pointer-coarse:after:top-1/2 pointer-coarse:after:left-1/2 pointer-coarse:after:size-11 pointer-coarse:after:-translate-1/2',
  {
    variants: {
      variant: {
        ghost: 'text-muted-foreground not-aria-disabled:hover:bg-accent not-aria-disabled:hover:text-foreground',
        secondary: 'border-input bg-field text-foreground not-aria-disabled:hover:border-muted-foreground not-aria-disabled:hover:bg-accent',
        danger: 'text-danger not-aria-disabled:hover:bg-danger/8',
      },
      size: { sm: 'size-8 pointer-coarse:size-11', md: 'size-10 pointer-coarse:size-11' },
    },
    defaultVariants: { variant: 'ghost', size: 'md' },
  },
)

export type IconButtonProps = Omit<React.ComponentProps<'button'>, 'children' | 'aria-label'> & {
  icon: IconName
  /** The button's name for screen readers, and its tooltip: "Hide sidebar", "Actions for API". */
  label: string
  variant?: 'ghost' | 'secondary' | 'danger'
  /** 32px or 40px; 44px to touch either way. */
  size?: 'sm' | 'md'
  /** A toggle's state, as aria-pressed. Left out, the button is no toggle. */
  pressed?: boolean
  /** The label in a small bubble on hover and keyboard focus. On unless false. */
  tooltip?: boolean
  /** Why it cannot be used now: it looks inactive, stays focusable, and the reason shows beside it as text, never only in the tooltip. */
  disabledReason?: string
}

/**
 * A button that is only an icon (the admin UI spec, 4.8). Its label is its
 * name, so it is never unnamed, and the tooltip shows the same words to the
 * eye: after 400ms of hover, at once on keyboard focus, never on touch, and
 * hidden from screen readers, which already hear the name. Usable on the
 * server and in a client island alike.
 */
export function IconButton({
  icon,
  label,
  variant,
  size,
  pressed,
  tooltip = true,
  disabledReason,
  className,
  type: buttonType = 'button',
  onClick,
  ...rest
}: IconButtonProps) {
  const reasonId = useId()
  const inactive = Boolean(disabledReason)
  const button = (
    <button
      type={inactive ? 'button' : buttonType}
      onClick={inactive && onClick ? (event) => event.preventDefault() : onClick}
      {...rest}
      aria-label={label}
      aria-pressed={pressed}
      aria-disabled={inactive ? true : rest['aria-disabled']}
      aria-describedby={cn(rest['aria-describedby'], inactive && reasonId) || undefined}
      data-inactive={inactive ? '' : undefined}
      className={cn(iconButtonVariants({ variant, size }), className)}
    >
      <Icon name={icon} />
    </button>
  )
  const withTip = tooltip ? (
    <span className="admin-tip-host relative inline-flex">
      {button}
      <span aria-hidden="true" className="admin-tip">
        <span className="block rounded-md border bg-popover px-2 py-1 text-xs text-popover-foreground shadow-raised">{label}</span>
      </span>
    </span>
  ) : (
    button
  )
  if (!inactive) return withTip
  return (
    <span className="inline-flex max-w-full flex-wrap items-center gap-x-3 gap-y-1">
      {withTip}
      <span id={reasonId} className="text-[13px]/[18px] text-pretty text-muted-foreground">
        {disabledReason}
      </span>
    </span>
  )
}
