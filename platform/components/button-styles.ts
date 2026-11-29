/*
 * The button's class names as plain strings, with no class merging or
 * variants library in the way, so a component that runs in the browser (the
 * language picker) can wear the same look without shipping them. button.tsx
 * builds its variants from these, so the two cannot drift apart.
 */
export const buttonBaseClass =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-md text-sm font-semibold transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring active:translate-y-px"

export const buttonVariantClass = {
  default:
    'bg-primary text-primary-foreground shadow-[inset_0_1px_0_0_rgb(255_255_255/0.14)] hover:bg-primary/88',
  outline: 'border border-input/70 bg-transparent text-foreground hover:border-foreground/40 hover:bg-accent',
  ghost: 'text-muted-foreground hover:bg-accent hover:text-foreground',
} as const

export const buttonSizeClass = {
  default: 'h-10 px-4',
  sm: 'h-8 gap-1.5 px-3 text-[13px]',
  lg: 'h-11 px-6',
  'icon-sm': 'size-8',
} as const

/** The ghost icon button, for a <summary> that opens a menu. */
export const ghostIconButtonClass = `${buttonBaseClass} ${buttonVariantClass.ghost} ${buttonSizeClass['icon-sm']}`

/**
 * The classes of a button of a given look, as a plain function: for a
 * component that runs in the browser (an error boundary, say) and so cannot
 * afford `Button`, which brings class merging, variants and Slot with it.
 * Nothing here merges, so add no class that clashes with the look's own;
 * where one is needed, use `Button`.
 */
export function buttonClass(variant: keyof typeof buttonVariantClass = 'default', size: keyof typeof buttonSizeClass = 'default'): string {
  return `${buttonBaseClass} ${buttonVariantClass[variant]} ${buttonSizeClass[size]}`
}
