import type { ComboOption } from './types'

/**
 * How a Combobox finds options as the owner types (the admin UI spec,
 * 4.42). Pure functions, so they run the same on the server, in the
 * browser and in a test, and stay quick over 2,000 options.
 */

/** Text with its case and accents taken off, so "pokemon" finds "Pokémon" and "ÉTÉ" finds "été". */
export function foldText(text: string): string {
  return text.normalize('NFD').replace(/\p{M}+/gu, '').toLocaleLowerCase('en')
}

/** The words of a text, folded: letters and digits, split at everything else. */
export function wordsOf(text: string): string[] {
  return foldText(text)
    .split(/[^\p{L}\p{N}]+/u)
    .filter(Boolean)
}

/**
 * Whether an option matches what was typed: every word typed must start a
 * word of its label or of one of its keywords ("cs2" finds
 * "Counter-Strike 2" through its keyword, "count str" through its label).
 */
export function matches(option: ComboOption, query: string): boolean {
  const typed = wordsOf(query)
  if (typed.length === 0) return true
  const words = [...wordsOf(option.label), ...(option.keywords ?? []).flatMap(wordsOf)]
  return typed.every((part) => words.some((word) => word.startsWith(part)))
}

/** Where the typed words start words of a label, as [start, end) ranges of the label itself, so the match can be marked. */
export function matchRanges(label: string, query: string): [number, number][] {
  const typed = wordsOf(query)
  if (typed.length === 0) return []
  const ranges: [number, number][] = []
  // Walk the label's own words with their places, folding each the way the query was folded.
  for (const found of label.matchAll(/[\p{L}\p{N}\p{M}]+/gu)) {
    const word = found[0]
    const folded = foldText(word)
    const part = typed.filter((piece) => folded.startsWith(piece)).toSorted((a, b) => b.length - a.length)[0]
    if (!part) continue
    // The folded prefix's length in the original word: walk until the folded text covers it.
    let end = 0
    while (end < word.length && foldText(word.slice(0, end)).length < part.length) end++
    ranges.push([found.index, found.index + end])
  }
  return ranges
}

export type ComboGroup = { id: string; label: string }

export type ComboList = {
  /** The options to show, in their groups, in order. */
  groups: { id: string | null; label: string | null; options: ComboOption[] }[]
  /** How many match in all. */
  total: number
  /** How many are shown: at most the cap. */
  shown: number
}

/** At most this many options are drawn at once. */
export const comboCap = 100

/**
 * The options that match, in their groups in the order the groups are
 * given (options with no group first), and in each group those whose label
 * starts with the text first, then the rest in their own order. At most
 * cap of them, so 2,000 options never put 2,000 rows in the page.
 */
export function filterOptions(options: readonly ComboOption[], query: string, groups: readonly ComboGroup[] = [], cap = comboCap): ComboList {
  const typed = foldText(query.trim())
  const found = options.filter((option) => matches(option, query))
  const first = (option: ComboOption) => (typed !== '' && foldText(option.label).startsWith(typed) ? 0 : 1)
  const ranked = found.map((option, index) => ({ option, index })).toSorted((a, b) => first(a.option) - first(b.option) || a.index - b.index)
  const order = new Map<string | null, number>([[null, -1], ...groups.map((group, index) => [group.id, index] as [string, number])])
  const labels = new Map<string | null, string | null>([[null, null], ...groups.map((group) => [group.id, group.label] as [string, string])])
  const byGroup = new Map<string | null, ComboOption[]>()
  for (const { option } of ranked) {
    const key = option.group !== undefined && order.has(option.group) ? option.group : null
    const list = byGroup.get(key) ?? []
    list.push(option)
    byGroup.set(key, list)
  }
  const sorted = [...byGroup.entries()].toSorted(([a], [b]) => (order.get(a) ?? 0) - (order.get(b) ?? 0))
  let left = cap
  const shownGroups: ComboList['groups'] = []
  for (const [id, list] of sorted) {
    if (left <= 0) break
    const taken = list.slice(0, left)
    left -= taken.length
    shownGroups.push({ id, label: labels.get(id) ?? null, options: taken })
  }
  return { groups: shownGroups, total: found.length, shown: Math.min(found.length, cap) }
}

/** The option whose label is exactly the text, in any case, so leaving a field with it typed out chooses it. */
export function exactOption(options: readonly ComboOption[], text: string): ComboOption | null {
  const folded = foldText(text.trim())
  if (folded === '') return null
  const found = options.filter((option) => !option.disabled && foldText(option.label) === folded)
  return found.length === 1 ? found[0] : null
}
