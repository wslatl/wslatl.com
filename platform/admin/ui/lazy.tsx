'use client'

import dynamic from 'next/dynamic'

/**
 * The heavy islands a server component names but a page often never
 * shows: a Table's selection and bulk bar, its Columns menu and row
 * expander, its Checkbox and Combobox filters, the button that posts and
 * the row menu's keys.
 * Each is a separate chunk of the browser's code, fetched where the page
 * draws one (the server still renders it, and the page's HTML names its
 * chunk, so there is no wait): a plain read-only list never loads any of
 * them. A server component cannot do this itself, since the bundler lists
 * every client module it can reach, even through a dynamic import, in the
 * page's first load; only a client module can split its own imports.
 */
export const MenuIsland = dynamic(() => import('./menu-island').then((module) => module.MenuIsland))
export const ActionButton = dynamic(() => import('./action/action-button').then((module) => module.ActionButton))
export const Checkbox = dynamic(() => import('./form/checkbox').then((module) => module.Checkbox))
export const Combobox = dynamic(() => import('./form/combobox').then((module) => module.Combobox))
export const RowSelect = dynamic(() => import('./data/table-select').then((module) => module.RowSelect))
export const SelectAll = dynamic(() => import('./data/table-select').then((module) => module.SelectAll))
export const BulkBar = dynamic(() => import('./data/table-select').then((module) => module.BulkBar))
export const ColumnsMenu = dynamic(() => import('./data/table-extras').then((module) => module.ColumnsMenu))
export const RowExpander = dynamic(() => import('./data/table-extras').then((module) => module.RowExpander))
