'use client'

import { cn } from '../../../lib/cn'
import { Icon } from '../icon'
import { useFieldControl } from './context'
import { useOwnId } from './field'
import { controlBox } from './text-input'

export type SelectOption = { value: string; label: string; disabled?: boolean }
export type SelectGroup = { group: string; options: SelectOption[] }

export type SelectProps = Omit<React.ComponentProps<'select'>, 'children' | 'multiple'> & {
  /** The choices, or the choices in groups, which become optgroups. */
  options: readonly SelectOption[] | readonly SelectGroup[]
  /** An empty first choice, as an example of what to pick: "Choose a category". */
  placeholder?: string
  width?: 'auto' | 'full'
}

const isGroups = (options: SelectProps['options']): options is readonly SelectGroup[] => options.length > 0 && 'group' in options[0]

/**
 * A native select (the admin UI spec, 4.15), so the keyboard, screen
 * readers, a phone's own picker and five languages all work as people
 * expect, in the TextInput's box with a chevron at its end. It never acts
 * on its own inside a form: it waits for Save like every field, since the
 * arrow keys change a closed select at every press on Windows.
 *
 * Up to about seven choices the owner should see at once, a RadioGroup is
 * the better control; past about fifteen, or anything looked up by name, a
 * Combobox.
 */
export function Select({ options, placeholder, width = 'full', id, name, required, disabled, className, 'aria-describedby': describedByProp, 'aria-invalid': invalidProp, ...rest }: SelectProps) {
  const field = useFieldControl()
  const ownId = useOwnId(id)
  const invalid = field?.invalid ?? (invalidProp === true || invalidProp === 'true')
  const locked = Boolean(field?.readOnly)
  const describedBy = [describedByProp, field?.describedBy].filter(Boolean).join(' ') || undefined
  const option = ({ value, label, disabled: off }: SelectOption) => (
    <option key={value} value={value} disabled={off}>
      {label}
    </option>
  )
  if (locked) {
    // A select cannot be read-only, so a locked one is drawn as the read-only
    // text of its choice: still focused, read and copied, never changed.
    const chosen = String(rest.value ?? rest.defaultValue ?? '')
    const all = isGroups(options) ? options.flatMap((group) => group.options) : (options as readonly SelectOption[])
    const shown = all.find((item) => item.value === chosen)?.label ?? chosen
    return (
      <div className={cn(controlBox({ readOnly: true }), width === 'full' ? 'w-full' : 'w-fit max-w-full', className)}>
        <input
          id={field?.id ?? ownId}
          readOnly
          value={shown}
          aria-describedby={describedBy}
          className="min-h-[inherit] w-full min-w-0 cursor-default bg-transparent px-3 py-2 text-foreground outline-none"
        />
      </div>
    )
  }
  return (
    <div className={cn(controlBox({ invalid, readOnly: locked, disabled }), width === 'full' ? 'w-full' : 'w-fit max-w-full', className)}>
      <select
        {...rest}
        id={field?.id ?? ownId}
        name={field?.name ?? name}
        data-kind="text"
        // Left on its empty first choice, it says "Choose one.", not "Fill in this field."
        data-empty="choose"
        data-step-up={field?.stepUp ? '' : undefined}
        required={field?.required ?? required}
        disabled={disabled}
        aria-invalid={invalid || undefined}
        aria-describedby={describedBy}
        className="min-h-[inherit] w-full min-w-0 cursor-pointer appearance-none bg-transparent py-2 pr-10 pl-3 text-foreground outline-none disabled:cursor-not-allowed"
      >
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {isGroups(options)
          ? options.map((group) => (
              <optgroup key={group.group} label={group.group}>
                {group.options.map(option)}
              </optgroup>
            ))
          : (options as readonly SelectOption[]).map(option)}
      </select>
      <Icon name="chevron-down" className="pointer-events-none absolute right-3 text-muted-foreground" />
    </div>
  )
}
