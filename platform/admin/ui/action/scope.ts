'use client'

import { createContext } from 'react'
import type { InlineResultValue } from '../inline-result'

/**
 * What a list around an action lends it (a Table's frame): how to draw the
 * page again so the rows show it as busy meanwhile, where a failure is said
 * above the rows, and whether rows are ticked, while which the rows' own
 * actions wait.
 */
export type ActionScope = {
  refresh: () => void
  failed: (failure: { label: string; subject?: string; message: string }) => void
  selecting: boolean
}
export const ActionScopeContext = createContext<ActionScope | null>(null)

/**
 * Where a result shows when the control that acted cannot hold it: a
 * Menu's item sits in a popover that closes as it is chosen, so its result
 * shows beside the Menu's button instead.
 */
export type ActionResultTarget = { show: (result: InlineResultValue) => void; clear: () => void }
export const ActionResultContext = createContext<ActionResultTarget | null>(null)
