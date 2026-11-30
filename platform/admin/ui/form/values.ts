import type { Json } from './types'

/**
 * How a Form reads its values from its own elements (the admin UI spec,
 * 4.11): each control is marked with data-kind and carries its name, so a
 * field stays a server-rendered child and nothing has to register.
 *
 * - text: the value as typed.
 * - number: a number, accepting "," or "." for the decimals, as German and
 *   French type them; empty is null; anything else is sent as typed, for
 *   the route to refuse with its own words.
 * - boolean: a checkbox or switch, ticked or not.
 * - choice: a radio button; the group's value is the ticked one's, or null.
 * - list, json: a hidden input holding JSON, kept by its control.
 * - secret: SecretField's marker. "keep" sends nothing, "clear" sends
 *   { clear: true }, "set" sends { set } with the value of the password
 *   input it names, which is never copied anywhere else.
 *
 * Locked fields (inside [data-locked]) and disabled controls are never
 * read, so they are never sent and never counted as changed.
 */
export type ControlKind = 'text' | 'number' | 'boolean' | 'choice' | 'list' | 'json' | 'secret'

export type Control = HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement

const knownKinds = new Set<string>(['text', 'number', 'boolean', 'choice', 'list', 'json', 'secret'])

/** The kind a control was marked with, or null for an element a form does not read. */
export function kindOf(element: Element): ControlKind | null {
  const kind = element.getAttribute('data-kind')
  return kind !== null && knownKinds.has(kind) ? (kind as ControlKind) : null
}

/** Every control a form reads inside root, in the order of the page. */
export function controlsIn(root: ParentNode): Control[] {
  return [...root.querySelectorAll<Control>('input[data-kind][name], select[data-kind][name], textarea[data-kind][name]')].filter(
    (control) => control.name !== '' && kindOf(control) !== null && !control.disabled && control.closest('[data-locked]') === null,
  )
}

/** A number as typed: "587", "2.5", "2,5". Empty is null; text that is no number stays text, for the route to refuse. */
export function parseNumber(typed: string): number | string | null {
  const text = typed.trim()
  if (text === '') return null
  // One kind of separator only: "1.234,5" could mean two things, so it is not read as either.
  const normal = text.includes(',') && text.includes('.') ? text : text.replace(',', '.')
  if (!/^[+-]?(?:\d+\.?\d*|\.\d+)$/.test(normal)) return text
  const value = Number(normal)
  return Number.isFinite(value) ? value : text
}

function parseJson(text: string): Json {
  try {
    return JSON.parse(text) as Json
  } catch {
    return null
  }
}

/** What one control holds, and whether it sends anything at all (a secret left as it was sends nothing). */
export function valueOf(control: Control): { sends: boolean; value: Json } {
  const kind = kindOf(control)
  switch (kind) {
    case 'number':
      return { sends: true, value: parseNumber(control.value) }
    case 'boolean':
      return { sends: true, value: control instanceof HTMLInputElement ? control.checked : control.value === 'true' }
    case 'choice':
      return { sends: true, value: control instanceof HTMLInputElement && control.checked ? control.value : null }
    case 'list':
    case 'json':
      return { sends: true, value: control.value === '' ? null : parseJson(control.value) }
    case 'secret': {
      const action = control.getAttribute('data-secret')
      if (action === 'clear') return { sends: true, value: { clear: true } }
      if (action === 'set') {
        const from = control.getAttribute('data-secret-from')
        const typed = from ? (control.ownerDocument.getElementById(from) as HTMLInputElement | null)?.value ?? '' : ''
        return typed === '' ? { sends: false, value: null } : { sends: true, value: { set: typed } }
      }
      return { sends: false, value: null }
    }
    default:
      return { sends: true, value: control.value }
  }
}

/**
 * Every value the form sends, by name. A radio group is one value, the
 * ticked button's; a name given twice otherwise keeps the last, as a
 * form post would.
 */
export function readValues(root: ParentNode): Record<string, Json> {
  const values: Record<string, Json> = {}
  for (const control of controlsIn(root)) {
    const { sends, value } = valueOf(control)
    if (kindOf(control) === 'choice') {
      if (!Object.hasOwn(values, control.name)) values[control.name] = null
      if (value !== null) values[control.name] = value
      continue
    }
    if (sends) values[control.name] = value
  }
  return values
}

/** The kind of each name the form reads, from its first control. */
export function kindsIn(root: ParentNode): Map<string, ControlKind> {
  const found = new Map<string, ControlKind>()
  for (const control of controlsIn(root)) {
    const kind = kindOf(control)
    if (kind && !found.has(control.name)) found.set(control.name, kind)
  }
  return found
}

/** A value as one of its kind, so 587 and "587" are the same port and "true" and true the same switch. */
export function normalized(kind: ControlKind | undefined, value: Json | undefined): Json {
  if (value === undefined) return kind === 'text' ? '' : null
  switch (kind) {
    case 'number':
      return typeof value === 'string' ? parseNumber(value) : value
    case 'boolean':
      return value === true || value === 'true'
    case 'text':
      return value === null ? '' : typeof value === 'string' ? value : String(value)
    case 'choice':
      return value === null || value === '' ? null : String(value)
    default:
      return value
  }
}

/** JSON with its keys in order, so two objects that hold the same compare the same. */
export function canonical(value: Json | undefined): string {
  if (value === undefined) return 'undefined'
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  if (value !== null && typeof value === 'object') {
    return `{${Object.keys(value)
      .toSorted()
      .map((key) => `${JSON.stringify(key)}:${canonical(value[key])}`)
      .join(',')}}`
  }
  return JSON.stringify(value)
}

/** The names whose value differs from where it started. A secret counts once it sends anything. */
export function changedNames(kinds: Map<string, ControlKind>, initial: Record<string, Json>, current: Record<string, Json>): string[] {
  const names = new Set([...kinds.keys(), ...Object.keys(current)])
  const changed: string[] = []
  for (const name of names) {
    const kind = kinds.get(name)
    if (kind === 'secret') {
      if (Object.hasOwn(current, name)) changed.push(name)
      continue
    }
    if (!Object.hasOwn(current, name)) continue
    if (canonical(normalized(kind, initial[name])) !== canonical(normalized(kind, current[name]))) changed.push(name)
  }
  return changed
}

/**
 * Puts a value back into a control the form owns outright: a text field,
 * a select, a checkbox, a radio button. A control that keeps its own state
 * (data-managed) is told through the form's reset listeners instead.
 */
export function writeValue(control: Control, value: Json | undefined): void {
  if (control.hasAttribute('data-managed')) return
  const kind = kindOf(control)
  if (kind === 'boolean' && control instanceof HTMLInputElement) control.checked = value === true || value === 'true'
  else if (kind === 'choice' && control instanceof HTMLInputElement) control.checked = value !== null && value !== undefined && String(value) === control.value
  else if (kind === 'text' || kind === 'number') control.value = value === null || value === undefined ? '' : String(value)
}
