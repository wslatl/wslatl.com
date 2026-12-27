import 'server-only'
// The one place the kit reads the app it sits in: platform.config.mjs at
// the app's root, two folders up from platform/admin/. In the kit's own repo
// the same path finds the kit's stand-in, and the tests that need another
// app's settings give this module a config of their own.
import platformConfig from '../../platform.config.mjs'
import type { PlatformConfig } from '../config.mjs'
import { createAdmin } from './admin'
import { accessAuth, sharedPassword } from './server/auth'
import { adminApp } from './server/core'

const config = platformConfig as PlatformConfig

/** The app's settings as the admin uses them. */
export const app = adminApp(config)

/**
 * The app's admin as the ready-made files under pages/ and routes/ use it:
 * the shared password when platform.config.mjs says admin.auth "password",
 * and WSLATL Access when it says "access".
 * With "custom" it is off, and the app makes its own with createAdmin.
 */
export const admin = createAdmin({ config, auth: { password: sharedPassword, access: accessAuth, custom: null }[config.admin.auth] })
