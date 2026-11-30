'use client'

import { createContext, useContext } from 'react'

/**
 * What the admin's client islands need to know about how this app runs,
 * so their words fit it without every page passing them on: how its
 * server restarts (the restart sentence of a setting), whether people sign
 * in with the shared password or accounts of their own (how the password
 * is asked again), and where signing in is (the link when a session ran
 * out). The signed-in layout hands it down from platform.config.mjs and
 * the app's check; nothing here is secret.
 */
export type AdminSetup = {
  restartHow: 'panel' | 'compose'
  signIn: 'shared' | 'account'
  signInPath: string
}

const fallback: AdminSetup = { restartHow: 'panel', signIn: 'shared', signInPath: '/admin/login' }

const AdminSetupContext = createContext<AdminSetup>(fallback)

export function AdminSetupProvider({ value, children }: { value: AdminSetup; children: React.ReactNode }) {
  return <AdminSetupContext value={value}>{children}</AdminSetupContext>
}

/** How this app runs, for a client island. The ready-made answers (a hosting panel, the shared password) outside the signed-in layout, as in a test. */
export function useAdminSetup(): AdminSetup {
  return useContext(AdminSetupContext)
}
