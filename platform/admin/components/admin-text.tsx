'use client'

import { createContext, useContext, useMemo } from 'react'
import { createTranslator } from 'next-intl'
import type { Locale } from '../../i18n/config'
import { adminFormats, adminTimeZone, englishText, translatorFor, type AdminMessages, type AdminText } from '../text'

/**
 * The app's own admin words a page hands its client islands: only the
 * namespaces the page names (<Page messages={['admin.guides.editor']}>),
 * each at its full path, so the browser gets those and nothing else.
 */
export type AppAdminMessages = Record<string, unknown>

type Value = { locale: Locale; t: AdminText; app: AppAdminMessages | null }

const AdminTextContext = createContext<Value | null>(null)

const english: Value = { locale: 'en', t: englishText, app: null }

/**
 * Hands the admin's words in one language to the admin's client components.
 * The admin's layouts put it around every page, with the admin's language
 * and only the admin's part of the messages; a page puts a second one
 * around its own content, in the page's language, with the app's words its
 * islands read.
 */
export function AdminTextProvider({
  locale,
  messages,
  app,
  children,
}: {
  locale: Locale
  messages: AdminMessages
  app?: AppAdminMessages
  children: React.ReactNode
}) {
  const value = useMemo(() => ({ locale, t: translatorFor(locale, messages), app: app ?? null }), [locale, messages, app])
  return <AdminTextContext value={value}>{children}</AdminTextContext>
}

/** The admin's words, and their language, in a client component. In English when nothing hands it any, as in a test. */
export function useAdminText(): Value {
  return useContext(AdminTextContext) ?? english
}

/** Values a message takes. */
type Values = Record<string, string | number | boolean | Date | null | undefined>

/** The app's own admin words in a client island, under one namespace: t('save') for admin.guides.editor.save. */
export type AppAdminText = ((key: string, values?: Values) => string) & { has: (key: string) => boolean }

/**
 * The app's own admin words under a namespace its page handed down, in the
 * page's language: `useAdminAppText('admin.guides.editor')('save')`. A key
 * the page did not hand down gives the key itself, as next-intl does, so a
 * missing namespace shows on the page instead of failing it.
 */
export function useAdminAppText(namespace: string): AppAdminText {
  const { locale, app } = useAdminText()
  return useMemo(() => {
    const translate = createTranslator({
      locale,
      messages: (app ?? {}) as never,
      namespace: namespace as never,
      timeZone: adminTimeZone,
      formats: adminFormats,
      onError: () => {},
      getMessageFallback: ({ key, namespace: within }) => [within, key].filter(Boolean).join('.'),
    }) as unknown as { (key: string, values?: Values): string; has(key: string): boolean }
    const text = ((key: string, values?: Values) => translate(key, values)) as AppAdminText
    text.has = (key: string) => translate.has(key)
    return text
  }, [locale, app, namespace])
}
