/**
 * What changes between two texts, line by line, then word by word inside
 * each changed pair (the admin UI spec, 4.50): Myers' O(ND) algorithm, with
 * no package, run on the server so the browser gets markup only. A file
 * past 2,000 changed lines, or one that is not text, is "too large".
 */

export type Segment = { text: string; changed: boolean }

export type DiffLine = {
  kind: 'same' | 'added' | 'removed'
  /** Its number in the text before, and after; null on the side it is not in. */
  before: number | null
  after: number | null
  text: string
  /** For a removed line paired with an added one: its words, the changed ones marked. */
  words?: Segment[]
  /** The change it belongs to, counted from 1. */
  change?: number
}

export type Diff = { tooLarge: true } | { tooLarge: false; lines: DiffLine[]; added: number; removed: number; changes: number }

/** The most changed lines (added and removed) a diff shows. */
export const changedLineLimit = 2000

type Op = '=' | '-' | '+'

/** A text's lines, its last newline not making an empty line of its own. */
export function splitLines(text: string): string[] {
  if (text === '') return []
  const lines = text.split(/\r\n|\n|\r/)
  if (lines.at(-1) === '') lines.pop()
  return lines
}

/** Myers' edit script between two lists that share no first or last item, or null past maxD edits. */
function core<T>(a: readonly T[], b: readonly T[], maxD: number): Op[] | null {
  const n = a.length
  const m = b.length
  // A side with nothing in it: every line of the other is a change, and too many is still too many.
  if ((n === 0 || m === 0) && n + m > maxD) return null
  if (n === 0) return Array.from({ length: m }, () => '+' as const)
  if (m === 0) return Array.from({ length: n }, () => '-' as const)
  const max = Math.min(n + m, maxD)
  const offset = max + 1
  const v = new Int32Array(2 * max + 3)
  // Each step's furthest points, for k from -d to d, so the path can be walked back.
  const trace: Int32Array[] = []
  for (let d = 0; d <= max; d++) {
    for (let k = -d; k <= d; k += 2) {
      let x = k === -d || (k !== d && v[offset + k - 1] < v[offset + k + 1]) ? v[offset + k + 1] : v[offset + k - 1] + 1
      let y = x - k
      while (x < n && y < m && a[x] === b[y]) {
        x++
        y++
      }
      v[offset + k] = x
      if (x >= n && y >= m) {
        trace.push(v.slice(offset - d, offset + d + 1))
        return walkBack(trace, n, m)
      }
    }
    trace.push(v.slice(offset - d, offset + d + 1))
  }
  return null
}

/** The script, from the last step's point back to the start. */
function walkBack(trace: readonly Int32Array[], n: number, m: number): Op[] {
  const ops: Op[] = []
  let x = n
  let y = m
  for (let d = trace.length - 1; d > 0; d--) {
    const before = trace[d - 1]
    const at = (k: number) => before[k + d - 1]
    const k = x - y
    const down = k === -d || (k !== d && at(k - 1) < at(k + 1))
    const fromK = down ? k + 1 : k - 1
    const fromX = at(fromK)
    const fromY = fromX - fromK
    const midX = down ? fromX : fromX + 1
    const midY = midX - k
    while (x > midX && y > midY) {
      ops.push('=')
      x--
      y--
    }
    ops.push(down ? '+' : '-')
    x = fromX
    y = fromY
  }
  while (x > 0 && y > 0) {
    ops.push('=')
    x--
    y--
  }
  return ops.toReversed()
}

/** The edit script between two lists, their shared start and end taken off first. */
function editScript<T>(a: readonly T[], b: readonly T[], maxD: number): Op[] | null {
  let start = 0
  while (start < a.length && start < b.length && a[start] === b[start]) start++
  let endA = a.length
  let endB = b.length
  while (endA > start && endB > start && a[endA - 1] === b[endB - 1]) {
    endA--
    endB--
  }
  const middle = core(a.slice(start, endA), b.slice(start, endB), maxD)
  if (middle === null) return null
  return [...Array.from({ length: start }, () => '=' as const), ...middle, ...Array.from({ length: a.length - endA }, () => '=' as const)]
}

/** A line's words, spaces and marks, so a change shows as the words that changed. */
const tokens = (text: string) => text.match(/\s+|[\p{L}\p{N}_]+|[^\s\p{L}\p{N}_]/gu) ?? []

/** Segments with the same mark joined, so the markup has as few runs as it can. */
function joined(segments: Segment[]): Segment[] {
  const out: Segment[] = []
  for (const segment of segments) {
    const last = out.at(-1)
    if (last && last.changed === segment.changed) last.text += segment.text
    else out.push({ ...segment })
  }
  return out
}

/**
 * The words that changed between two lines: each side's text, cut into
 * runs that changed and runs that did not. Lines too unlike to compare
 * word by word come back whole, marked changed.
 */
export function diffWords(before: string, after: string): { before: Segment[]; after: Segment[] } {
  const a = tokens(before)
  const b = tokens(after)
  const ops = a.length + b.length > 4000 ? null : editScript(a, b, 400)
  if (ops === null) return { before: [{ text: before, changed: true }], after: [{ text: after, changed: true }] }
  const left: Segment[] = []
  const right: Segment[] = []
  let i = 0
  let j = 0
  for (const op of ops) {
    if (op === '=') {
      left.push({ text: a[i++], changed: false })
      right.push({ text: b[j++], changed: false })
    } else if (op === '-') left.push({ text: a[i++], changed: true })
    else right.push({ text: b[j++], changed: true })
  }
  return { before: joined(left), after: joined(right) }
}

/**
 * Two texts' differences, line by line: unchanged lines, and each change
 * as its removed lines then its added ones, each pair compared word by
 * word. Not text (a NUL in it) or more changed lines than the limit, and
 * it is too large to show.
 */
export function diffLines(before: string, after: string, { limit = changedLineLimit }: { limit?: number } = {}): Diff {
  if (before.includes('\u0000') || after.includes('\u0000')) return { tooLarge: true }
  const a = splitLines(before)
  const b = splitLines(after)
  const ops = editScript(a, b, limit)
  if (ops === null) return { tooLarge: true }
  const lines: DiffLine[] = []
  let i = 0
  let j = 0
  let added = 0
  let removed = 0
  let changes = 0
  for (let at = 0; at < ops.length; ) {
    if (ops[at] === '=') {
      lines.push({ kind: 'same', before: i + 1, after: j + 1, text: a[i] })
      i++
      j++
      at++
      continue
    }
    // One change: every removed and added line in a row, the removed ones first.
    changes++
    const gone: DiffLine[] = []
    const come: DiffLine[] = []
    while (at < ops.length && ops[at] !== '=') {
      if (ops[at] === '-') {
        gone.push({ kind: 'removed', before: i + 1, after: null, text: a[i], change: changes })
        i++
      } else {
        come.push({ kind: 'added', before: null, after: j + 1, text: b[j], change: changes })
        j++
      }
      at++
    }
    for (let pair = 0; pair < Math.min(gone.length, come.length); pair++) {
      const words = diffWords(gone[pair].text, come[pair].text)
      gone[pair].words = words.before
      come[pair].words = words.after
    }
    removed += gone.length
    added += come.length
    lines.push(...gone, ...come)
  }
  return { tooLarge: false, lines, added, removed, changes }
}

export type Fold = { kind: 'line'; line: DiffLine } | { kind: 'fold'; lines: DiffLine[] }

/**
 * The lines to show and the runs to fold: unchanged lines more than twice
 * context in a row fold away, keeping context lines on each side of a
 * change; at the start and end of the text, only the side next to a
 * change is kept.
 */
export function foldLines(lines: readonly DiffLine[], context = 3): Fold[] {
  const out: Fold[] = []
  let at = 0
  while (at < lines.length) {
    if (lines[at].kind !== 'same') {
      out.push({ kind: 'line', line: lines[at] })
      at++
      continue
    }
    let end = at
    while (end < lines.length && lines[end].kind === 'same') end++
    const run = lines.slice(at, end)
    const first = at === 0
    const last = end === lines.length
    const keepBefore = first ? 0 : context
    const keepAfter = last ? 0 : context
    if (run.length > keepBefore + keepAfter && run.length > 2 * context) {
      for (const line of run.slice(0, keepBefore)) out.push({ kind: 'line', line })
      out.push({ kind: 'fold', lines: run.slice(keepBefore, run.length - keepAfter) })
      for (const line of run.slice(run.length - keepAfter)) out.push({ kind: 'line', line })
    } else for (const line of run) out.push({ kind: 'line', line })
    at = end
  }
  return out
}

/** A split view's rows: unchanged lines on both sides, a change's removed and added lines side by side. */
export type SplitRow = { before: DiffLine | null; after: DiffLine | null }

export function splitRows(lines: readonly DiffLine[]): SplitRow[] {
  const rows: SplitRow[] = []
  for (let at = 0; at < lines.length; ) {
    const line = lines[at]
    if (line.kind === 'same') {
      rows.push({ before: line, after: line })
      at++
      continue
    }
    const gone: DiffLine[] = []
    const come: DiffLine[] = []
    const change = line.change
    while (at < lines.length && lines[at].kind !== 'same' && lines[at].change === change) {
      if (lines[at].kind === 'removed') gone.push(lines[at])
      else come.push(lines[at])
      at++
    }
    for (let pair = 0; pair < Math.max(gone.length, come.length); pair++) rows.push({ before: gone[pair] ?? null, after: come[pair] ?? null })
  }
  return rows
}

export type Decision = 'mine' | 'theirs' | 'both'

/**
 * The text a resolve gives back (4.50): every unchanged line, and for each
 * change the owner's lines, the other side's, or both, the owner's first.
 * mine says which side is the owner's. A change not decided keeps the
 * owner's lines. The text ends with a newline when the owner's did.
 */
export function mergeText(lines: readonly DiffLine[], decisions: Readonly<Record<number, Decision>>, mine: 'before' | 'after', endsWithNewline = true): string {
  const out: string[] = []
  for (let at = 0; at < lines.length; ) {
    const line = lines[at]
    if (line.kind === 'same') {
      out.push(line.text)
      at++
      continue
    }
    const change = line.change ?? 0
    const gone: string[] = []
    const come: string[] = []
    while (at < lines.length && lines[at].kind !== 'same' && lines[at].change === change) {
      if (lines[at].kind === 'removed') gone.push(lines[at].text)
      else come.push(lines[at].text)
      at++
    }
    const own = mine === 'before' ? gone : come
    const other = mine === 'before' ? come : gone
    const choice = decisions[change] ?? 'mine'
    out.push(...(choice === 'mine' ? own : choice === 'theirs' ? other : [...own, ...other]))
  }
  return out.join('\n') + (endsWithNewline && out.length > 0 ? '\n' : '')
}
