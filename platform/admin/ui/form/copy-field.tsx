import { cn } from '../../../lib/cn'
import { CopyValue } from '../copy-value'
import { type } from '../type'

export type CopyFieldProps = {
  label: string
  value: string
  /** Hosts, ports, user names, keys: Geist Mono. */
  mono?: boolean
  help?: string
  /** lg: a value that is the point of its block, such as a two-factor setup key. */
  size?: 'md' | 'lg'
  className?: string
}

/**
 * A value to copy, in a well (the admin UI spec, 4.20): a host, a port, a
 * user name, a webhook address that is not secret, a key while enrolling.
 * Never a saved secret. The value selects in one tap without script, wraps
 * anywhere, and its Copy button is named "Copy {label}"; "Copied" is
 * spoken. No hooks, so a server page and a client island draw the same.
 */
export function CopyField({ label, value, mono = false, help, size = 'md', className }: CopyFieldProps) {
  return (
    <div className={cn('flex min-w-0 flex-col', className)}>
      <span className={cn(type.label, 'text-foreground')}>{label}</span>
      {help && <span className={cn(type.help, 'mt-0.5')}>{help}</span>}
      <div className="mt-2 flex min-w-0 items-center gap-2 rounded-md border bg-background py-1.5 pr-1.5 pl-3">
        <span
          data-copy-value=""
          translate={mono ? 'no' : undefined}
          className={cn('min-w-0 flex-1 text-foreground select-all wrap-anywhere', mono && 'font-mono', size === 'lg' ? 'text-lg font-semibold tracking-wider' : 'text-sm')}
        >
          {value}
        </span>
        <CopyValue value={value} name={label} />
      </div>
    </div>
  )
}

export type CodeProps = {
  children: string
  /** A Copy button after the chip, named "Copy {label}"; the chip's text unless given. */
  copy?: boolean
  label?: string
  className?: string
}

/**
 * Inline code in its chip (the admin UI spec, 2.2 and 4.20): a version, a
 * commit, a setting's name, a repository path, a Message-ID. With copy, a
 * 24px Copy button sits after it and never wraps away from it.
 */
export function Code({ children, copy = false, label, className }: CodeProps) {
  if (!copy) return <code className={cn(type.code, className)}>{children}</code>
  return (
    <span className={cn('inline-flex max-w-full items-center gap-1 align-baseline', className)}>
      <code data-copy-value="" className={type.code}>
        {children}
      </code>
      <CopyValue value={children} name={label ?? children} compact />
    </span>
  )
}
