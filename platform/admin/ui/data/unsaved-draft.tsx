'use client'

import { useCallback, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react'
import { AlertBox } from '../alert-box'
import { useAdminText } from '../../components/admin-text'
import { Button } from '../button'
import { toast } from '../toast'
import { diffLines } from './diff'
import { DiffResolve } from './diff-resolve'
import { afterSave, browserStorage, forget, keep, readKept, keepUnder, keptToOffer, needsResolve, newDraftId, unsavedKey, type Kept, type Listing, type Offer } from './unsaved'

export type UnsavedDraftOptions = {
  /** How the editor was opened: a path on the server, or for a new text its category, name and language. It only makes the key; what is kept is `meta`. */
  opened: { path: string | null; category?: string; slug?: string; locale?: string }
  /** Starts every key, so two apps (or two editors) on one origin never see each other's text. */
  prefix?: string
  /** What the editor holds now. */
  text: string
  /** The text the editor opened with: the server's text, or for a new text its template. Text equal to it has nothing to keep, so an untouched editor never buries a real draft. */
  baseText: string
  /** For a new text, what the person has chosen now (category, name, language). It is kept with the text and handed back to onRestore. */
  meta?: { category?: string; slug?: string; locale?: string }
  /** The server's id for the version the editor is on (null for a new text). */
  sha: string | null
  /** Puts restored text into the editor, with what was kept beside it (its category, name and language). */
  onRestore: (text: string, kept: Kept) => void
  /** The browser's storage unless a test hands another. */
  storage?: Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> & Listing
}

/**
 * Unsaved text kept in this browser (the admin UI spec, "Never losing work"):
 * a copy is written as the editor's text changes, offered back on the next
 * visit, and gone once saved. Text fields only, never a secret.
 *
 * Rules it keeps, each with a test:
 * - While a kept text is on offer nothing replaces it; Restore or Discard
 *   decides. A text opened from the server keeps nothing until then; a new
 *   one has a key of its own and keeps from its first change.
 * - Restore onto the version the text was typed on puts it back. Onto a
 *   different one it opens the diff to decide change by change, never
 *   replacing the newer text unseen.
 * - Discard is an Undo toast, never a silent loss.
 * - Storage that is blocked or full loses the convenience and nothing else.
 *
 * Draw the offer with <UnsavedDraftOffer draft={...} serverText={...} />.
 */
/** How long typing must pause before the text is written to storage. */
const keepAfter = 500

export function useUnsavedDraft({ opened, prefix, text, baseText, meta, sha, onRestore, storage }: UnsavedDraftOptions) {
  const { t } = useAdminText()
  const [initialKey] = useState(() => unsavedKey({ ...opened, prefix, draft: opened.path ? '' : newDraftId() }))
  const own = useRef(initialKey)
  const offeredKey = useRef<string | null>(null)
  const wasDirty = useRef(false)
  // The write waiting for typing to pause. Leaving the page runs it instead of dropping it.
  const pending = useRef<(() => void) | null>(null)
  const editing = useRef({ text, baseText })
  const [looked, setLooked] = useState(false)
  const [offer, setOffer] = useState<Offer | null>(null)
  const [resolving, setResolving] = useState(false)
  const store = useCallback(() => storage ?? browserStorage(), [storage])

  // Opened once; a later change of `opened` is a different editor, so the lookup reads it as it is now, not as a dependency.
  const lookUp = useEffectEvent(() => keptToOffer({ ...opened, prefix }, store()))

  // Once, in the browser: storage is not there on the server, so the offer cannot be part of the first render.
  useEffect(() => {
    const found = lookUp()
    offeredKey.current = found?.key ?? null
    // oxlint-disable-next-line react/set-state-in-effect -- the offer comes from browser storage, which only exists after mount
    setOffer(found)
    setLooked(true)
  }, [])

  // Keep what is typed, under the editor's own key unless that key's text is on offer, half a second after typing stops.
  // Nothing is kept before the offer lookup has run, so a kept text is never overwritten before it is offered.
  const { category, slug, locale } = meta ?? {}
  useEffect(() => {
    editing.current = { text, baseText }
    // Whatever was waiting belongs to older text; this run's own write replaces it.
    pending.current = null
    if (!looked) return
    const under = keepUnder({ own: own.current, offered: offer?.key ?? null })
    if (!under) return
    const write = () => {
      if (pending.current !== write) return
      pending.current = null
      clearTimeout(timer)
      if (text !== baseText) {
        wasDirty.current = true
        keep(under, { source: text, sha, savedAt: Date.now(), category, slug, locale }, store())
      } else if (wasDirty.current) {
        // Typed back to where it started: nothing left to keep.
        wasDirty.current = false
        forget(under, store())
      }
    }
    pending.current = write
    const timer = setTimeout(write, keepAfter)
    return () => clearTimeout(timer)
  }, [looked, text, baseText, sha, offer, category, slug, locale, store])

  // Leaving inside the half second must not lose the last typing: moving to another admin page unmounts the editor
  // with no pagehide, and a phone may close a hidden tab without one.
  useEffect(() => {
    const flush = () => pending.current?.()
    const hidden = () => {
      if (document.visibilityState === 'hidden') flush()
    }
    window.addEventListener('pagehide', flush)
    document.addEventListener('visibilitychange', hidden)
    return () => {
      window.removeEventListener('pagehide', flush)
      document.removeEventListener('visibilitychange', hidden)
      flush()
    }
  }, [])

  const clear = useCallback(
    (key: string) => {
      forget(key, store())
      offeredKey.current = null
      setOffer(null)
      setResolving(false)
    },
    [store],
  )

  const restore = useCallback(() => {
    if (!offer) return
    if (needsResolve(offer.kept, sha)) setResolving(true)
    else {
      clear(offer.key)
      onRestore(offer.kept.source, offer.kept)
    }
  }, [offer, sha, clear, onRestore])

  /** The owner decided every change in the diff: the merged text goes into the editor. */
  const resolve = useCallback(
    (merged: string) => {
      if (!offer) return
      clear(offer.key)
      onRestore(merged, offer.kept)
    },
    [offer, clear, onRestore],
  )

  const discard = useCallback(() => {
    if (!offer) return
    const { key, kept } = offer
    clear(key)
    toast({
      tone: 'neutral',
      title: t('ui.draft.discarded'),
      action: {
        label: t('ui.toast.undo'),
        run: () => {
          // Typing since the Discard is kept under this key now and is newer: Undo must not write over it.
          // Typing under 500 ms old is not in storage yet, but it is in the editor.
          if (readKept(key, store()) || (key === own.current && editing.current.text !== editing.current.baseText)) {
            toast({ tone: 'neutral', title: t('ui.draft.notRestored'), body: t('ui.draft.typedSince') })
            return
          }
          keep(key, kept, store())
          offeredKey.current = key
          setOffer({ key, kept })
        },
      },
    })
  }, [offer, clear, store, t])

  /**
   * Call when a save has answered. `path` is where the text lives now, `sha`
   * the version just saved, and `latest` the text typed while the save was on
   * its way (null if nothing was).
   */
  const saved = useCallback(
    ({ path, sha: savedSha, latest }: { path: string; sha: string | null; latest: string | null }) => {
      // A write still waiting was meant for the key before the save; latest
      // below is what is kept from now on, under the saved path.
      pending.current = null
      const done = afterSave({ path, own: own.current, offered: offeredKey.current, typed: latest !== null, prefix })
      for (const key of done.forget) forget(key, store())
      if (done.keep && latest !== null) keep(done.keep, { source: latest, sha: savedSha, savedAt: Date.now(), category, slug, locale }, store())
      own.current = done.own
    },
    [prefix, store, category, slug, locale],
  )

  return { offer, newer: offer ? needsResolve(offer.kept, sha) : false, resolving, restore, resolve, discard, cancelResolve: () => setResolving(false), saved }
}

export type UnsavedDraft = ReturnType<typeof useUnsavedDraft>

/**
 * What a returning editor sees at the top: the kept text's time, a line
 * saying the server has a newer version when it does, Restore and Discard;
 * and after Restore onto a newer version, the diff to decide.
 */
export function UnsavedDraftOffer({ draft, serverText, lang, className }: { draft: UnsavedDraft; serverText: string; lang?: string; className?: string }) {
  const { t } = useAdminText()
  const { offer } = draft
  const diff = useMemo(() => (offer && draft.resolving ? diffLines(serverText, offer.kept.source) : null), [offer, draft.resolving, serverText])
  if (!offer) return null
  if (draft.resolving) {
    return (
      <div className={className}>
        {diff && !diff.tooLarge ? (
          <DiffResolve
            title={t('ui.draft.resolveTitle')}
            lines={diff.lines}
            mine="after"
            labels={{ before: t('ui.draft.theirs'), after: t('ui.draft.mine') }}
            onResolve={draft.resolve}
            endsWithNewline={offer.kept.source.endsWith('\n')}
            lang={lang}
          />
        ) : (
          <p className="text-sm">{t('ui.diff.tooLarge')}</p>
        )}
        <div className="mt-3 flex flex-wrap gap-2">
          <Button size="sm" onClick={draft.cancelResolve}>
            {t('ui.dialog.cancel')}
          </Button>
          <Button size="sm" variant="ghost" onClick={draft.discard}>
            {t('ui.draft.discard')}
          </Button>
        </div>
      </div>
    )
  }
  return (
    <AlertBox
      tone="info"
      live="polite"
      prefix={t('ui.tone.info')}
      className={className}
      actions={
        <>
          <Button size="sm" variant="primary" onClick={draft.restore}>
            {t('ui.draft.restore')}
          </Button>
          <Button size="sm" onClick={draft.discard}>
            {t('ui.draft.discard')}
          </Button>
        </>
      }
    >
      <p>{t('ui.draft.found', { at: new Date(offer.kept.savedAt) })}</p>
      {draft.newer && <p>{t('ui.draft.newer')}</p>}
    </AlertBox>
  )
}

export type { Kept }
