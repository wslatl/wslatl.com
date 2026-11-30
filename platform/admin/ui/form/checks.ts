import { controlsIn, kindOf, parseNumber, valueOf, type Control } from './values'

/**
 * The checks a form makes in the browser (the admin UI spec, 4.11), read
 * from each control's own attributes, so the same field is checked the same
 * way wherever it sits: required, a number's range, a length, a pattern,
 * an email or https address. The words are the kit's, in the page's
 * language (ui.check.*); a control with words of its own for what is wrong
 * sets data-problem, as a Combobox does for text that is not one of its
 * options. The browser's own bubbles are off (noValidate), since they
 * speak the browser's language, not the admin's.
 *
 * Number rules live in data attributes (data-min, data-max, data-numeric),
 * because a numeric TextInput is a text input, where min and max mean
 * nothing to the browser. Lengths too (data-max-length), so a paste past
 * the limit is never cut off without a word.
 */
export type CheckKey = 'required' | 'choose' | 'chooseSome' | 'addOne' | 'range' | 'min' | 'max' | 'whole' | 'number' | 'url' | 'email' | 'tooLong' | 'tooShort' | 'pattern'

export type Problem = { key: CheckKey; values?: Record<string, number> } | { text: string }

const isEmpty = (control: Control) => {
  const kind = kindOf(control)
  if (kind === 'list' || kind === 'json') {
    const { value } = valueOf(control)
    if (value === null) return true
    if (Array.isArray(value)) return value.length === 0
    if (typeof value === 'object' && Array.isArray(value.values)) return value.values.length === 0
    return false
  }
  if (kind === 'boolean' && control instanceof HTMLInputElement) return !control.checked
  if (kind === 'secret') return false
  return control.value.trim() === ''
}

const numberAttr = (control: Element, name: string) => {
  const raw = control.getAttribute(name)
  if (raw === null || raw.trim() === '') return null
  const value = Number(raw)
  return Number.isFinite(value) ? value : null
}

/** A pattern as the browser reads one: the whole value must match. A pattern that is no regular expression checks nothing. */
function matchesPattern(pattern: string, value: string): boolean {
  try {
    return new RegExp(`^(?:${pattern})$`, 'v').test(value)
  } catch {
    try {
      return new RegExp(`^(?:${pattern})$`, 'u').test(value)
    } catch {
      return true
    }
  }
}

/** An email address of the plain shape: something, an @, a domain with a dot. The route checks it again, as it checks everything. */
const emailShape = /^[^\s@]+@[^\s@.]+(?:\.[^\s@.]+)+$/

function isHttps(value: string): boolean {
  try {
    const url = new URL(value)
    return url.protocol === 'https:' && url.hostname !== ''
  } catch {
    return false
  }
}

/** What is wrong with one control's value, or null. An empty control that may be empty is never wrong. */
export function problemOf(control: Control): Problem | null {
  const own = control.getAttribute('data-problem')
  if (own) return { text: own }
  const required = control.required || control.hasAttribute('data-required')
  if (isEmpty(control)) {
    if (!required) return null
    const empty = control.getAttribute('data-empty')
    return { key: empty === 'choose' || empty === 'chooseSome' || empty === 'addOne' ? empty : 'required' }
  }
  const kind = kindOf(control)
  const text = control.value
  if (kind === 'number') {
    const value = parseNumber(text)
    const whole = control.getAttribute('data-numeric') !== 'decimal'
    if (typeof value !== 'number') return { key: whole ? 'whole' : 'number' }
    if (whole && !Number.isInteger(value)) return { key: 'whole' }
    const min = numberAttr(control, 'data-min')
    const max = numberAttr(control, 'data-max')
    if ((min !== null && value < min) || (max !== null && value > max)) {
      if (min !== null && max !== null) return { key: 'range', values: { min, max } }
      return min !== null ? { key: 'min', values: { min } } : { key: 'max', values: { max: max as number } }
    }
    return null
  }
  if (kind !== 'text') return null
  const length = [...text].length
  const maxLength = numberAttr(control, 'data-max-length')
  if (maxLength !== null && length > maxLength) return { key: 'tooLong', values: { max: maxLength } }
  const minLength = numberAttr(control, 'data-min-length')
  if (minLength !== null && length < minLength) return { key: 'tooShort', values: { min: minLength } }
  const type = control.getAttribute('type')
  if (type === 'email' && !emailShape.test(text.trim())) return { key: 'email' }
  if (type === 'url' && !isHttps(text.trim())) return { key: 'url' }
  const pattern = control.getAttribute('pattern')
  if (pattern && !matchesPattern(pattern, text)) return { key: 'pattern' }
  return null
}

/** True when a control is out of sight for now (progressive disclosure): hidden fields keep their values and are not checked. */
export function isHidden(control: Element): boolean {
  return control.closest('[hidden], [inert]') !== null
}

/**
 * What is wrong with a field, by its name: its controls in order, the
 * first problem found. A radio group with none ticked, when it must have
 * one, is "Choose one."
 */
export function problemOfName(root: ParentNode, name: string): Problem | null {
  const controls = controlsIn(root).filter((control) => control.name === name && !isHidden(control))
  if (controls.length === 0) return null
  const radios = controls.filter((control) => kindOf(control) === 'choice')
  if (radios.length > 0) {
    const required = radios.some((radio) => radio.required)
    const ticked = radios.some((radio) => radio instanceof HTMLInputElement && radio.checked)
    return required && !ticked ? { key: 'choose' } : null
  }
  for (const control of controls) {
    const problem = problemOf(control)
    if (problem) return problem
  }
  return null
}
