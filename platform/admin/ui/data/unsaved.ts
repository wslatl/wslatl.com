/**
 * Unsaved text an editor keeps in this browser, so a closed tab loses
 * nothing (the admin UI spec, "Never losing work"). Each entry records which
 * version on the server the text was typed on. Restoring text onto the same
 * version just puts it back; onto a newer one it goes through the diff, so
 * kept text never silently overwrites a newer version. Kept text goes only
 * when what it holds is saved, or with Discard.
 *
 * Text fields only, never a secret: this is plain localStorage.
 */

export type Kept = {
  source: string
  /** The server's id for the version the text was typed on (GitHub's sha, say); null for a text not on the server yet. */
  sha: string | null
  savedAt: number
  /** For a new text, where it was going when it was kept. */
  category?: string
  slug?: string
  locale?: string
}

/** Text kept under key, as the editor offers it back. */
export type Offer = { key: string; kept: Kept }

type Store = Pick<Storage, 'getItem' | 'setItem' | 'removeItem'>
/** Storage that can also say which keys it holds. */
export type Listing = Pick<Storage, 'getItem' | 'key' | 'length'>

export const defaultPrefix = 'admin-unsaved:'

/** The browser's storage, or none: on the server, or when the browser has it turned off. */
export function browserStorage(): Storage | null {
  try {
    return typeof window === 'undefined' ? null : window.localStorage
  } catch {
    return null
  }
}

/**
 * Where a text is kept: by its path once it is on the server, and for a new
 * one under a key of its own (`draft`), made when the editor opens. A new
 * page never knows its name yet, so a key made only from how the editor was
 * opened was one key for every new text in a category and language, and
 * saving one deleted another's. How it was opened still starts the key, so
 * text typed for one is never offered back for another opened differently.
 */
export function unsavedKey({
  path,
  category = '',
  slug = '',
  locale = 'en',
  draft = '',
  prefix = defaultPrefix,
}: {
  path: string | null
  category?: string
  slug?: string
  locale?: string
  draft?: string
  prefix?: string
}): string {
  return `${prefix}${path ?? `new:${category}/${slug}/${locale}/${draft}`}`
}

/** A new text's own part of its key, so no two in this browser share one. */
export function newDraftId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`
}

/**
 * The text kept under key, or null. Never throws: storage can be off, and an
 * entry can be broken, or from before the version was recorded, in which
 * case restoring it could overwrite a newer one.
 */
export function readKept(key: string, store: Pick<Storage, 'getItem'> | null = browserStorage()): Kept | null {
  try {
    const kept = JSON.parse(store?.getItem(key) ?? 'null') as Partial<Kept> | null
    if (!kept || typeof kept.source !== 'string' || typeof kept.savedAt !== 'number') return null
    if (kept.sha !== null && typeof kept.sha !== 'string') return null
    return kept as Kept
  } catch {
    return null
  }
}

export function keep(key: string, kept: Kept, store: Store | null = browserStorage()): void {
  try {
    store?.setItem(key, JSON.stringify(kept))
  } catch {
    // Not kept, then: the browser is out of room or will not store it.
  }
}

export function forget(key: string, store: Store | null = browserStorage()): void {
  try {
    store?.removeItem(key)
  } catch {
    // Nothing kept to forget.
  }
}

/**
 * The text a newly opened editor offers to restore, with the key it is kept
 * under: what this path kept, or for a new text the newest kept by one
 * opened with the same category, name and language. Null when there is
 * none. Never throws.
 */
export function keptToOffer(
  opened: { path: string | null; category?: string; slug?: string; locale?: string; prefix?: string },
  store: Listing | null = browserStorage(),
): Offer | null {
  if (opened.path) {
    const key = unsavedKey({ path: opened.path, prefix: opened.prefix })
    const kept = readKept(key, store)
    return kept ? { key, kept } : null
  }
  if (!store) return null
  // Every new text opened this way has a key that starts with this.
  const start = unsavedKey({ ...opened, path: null })
  let newest: Offer | null = null
  try {
    for (let index = 0; index < store.length; index++) {
      const key = store.key(index)
      if (!key?.startsWith(start)) continue
      const kept = readKept(key, store)
      if (kept && (!newest || kept.savedAt > newest.kept.savedAt)) newest = { key, kept }
    }
  } catch {
    return null
  }
  return newest
}

/**
 * Where the editor keeps what is typed: under its own key, except while
 * that key's text is the one on offer, which nothing replaces before Restore
 * or Discard decides it. A text opened from the server shares its key with
 * what it offers, so it keeps nothing until then; a new one has a key of its
 * own, so its text is kept from the first change.
 */
export function keepUnder({ own, offered }: { own: string; offered: string | null }): string | null {
  return own === offered ? null : own
}

/**
 * What a save that answered does to the kept text. The text is on the server
 * at path now, so from here on it is kept under that path, where the page it
 * opens under looks: what was typed while the save was on its way waits
 * there, and with nothing typed, what was kept there goes. A new text's own
 * key is done with. The key on offer is never touched, whoever's it is,
 * since only Restore or Discard decides that text.
 */
export function afterSave({
  path,
  own,
  offered,
  typed,
  prefix,
}: {
  path: string
  own: string
  offered: string | null
  typed: boolean
  prefix?: string
}): {
  forget: string[]
  keep: string | null
  own: string
} {
  const onServer = unsavedKey({ path, prefix })
  const done = own !== onServer && own !== offered ? [own] : []
  if (onServer === offered) return { forget: done, keep: null, own: onServer }
  return { forget: typed ? done : [...done, onServer], keep: typed ? onServer : null, own: onServer }
}

/**
 * What the editor holds once a save has answered: the saved version of the
 * text that was sent, unless more was typed while the save was on its way,
 * which stays as typed, still unsaved.
 */
export function textAfterSave({ sent, saved, latest }: { sent: string; saved: string; latest: string }): string {
  return latest === sent ? saved : latest
}

/**
 * The sha rule: kept text typed on another version than the one the server
 * has now must not replace anything. Restore then opens the diff, and the
 * owner decides each change.
 */
export function needsResolve(kept: Pick<Kept, 'sha'>, currentSha: string | null): boolean {
  return kept.sha !== currentSha
}
