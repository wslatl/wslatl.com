import 'server-only'
import { createCipheriv, createDecipheriv, randomBytes, randomUUID } from 'node:crypto'
import { mkdir, open, readFile, rename, rm, stat } from 'node:fs/promises'
import { dirname, join, resolve, sep } from 'node:path'
import { firstSeedIds, seedRoles } from '@/data/careers'
import { careersKey } from './key'
import { isBillingRole, type Application, type ApplicationStatus, type Personal, type Role } from './types'

/**
 * Careers data: the roles, and the applications people send.
 *
 * One JSON file, careers.json, in site-data/ beside .env in the server's
 * folder, never inside .updater/releases/, so installing an update leaves it
 * alone. A release runs from .updater/releases/<tag>/, so the server's folder
 * is the part of the working folder before .updater. CAREERS_DATA_DIR points
 * elsewhere; a path inside .updater is refused.
 *
 * Each application's personal fields are sealed with AES-256-GCM under
 * CAREERS_KEY, which lives in the panel's startup variables and never in
 * .env: the host's backups include the server's folder, .env with it, so a
 * backup holds the sealed text and never the key.
 *
 * Every change reads, edits and writes the whole file under a lock: a queue
 * kept on globalThis (Next may load this module more than once in one
 * server), and a lock file beside careers.json for the few seconds two
 * processes overlap during an update's switch. The new file is written,
 * synced to disk and then renamed over the old one, so a crash leaves one
 * whole file or the other.
 *
 * shortcut: one file, rewritten whole on every change; move to SQLite if
 * applications ever number in the thousands.
 */

/** Days an accepted or declined application is kept after its decision. */
export const KEEP_DAYS = 90
const DAY = 24 * 60 * 60 * 1000

interface StoredApplication {
  id: string
  roleId: string
  /** The role's English title when it was sent, so a removed role still reads. */
  roleTitle: string
  status: ApplicationStatus
  createdAt: string
  decidedAt: string | null
  /** base64 of iv (12 bytes), tag (16 bytes) and the sealed JSON of the personal fields. */
  sealed: string
}

interface StoreFile {
  version: 1
  roles: Role[]
  applications: StoredApplication[]
  /** Every seed role this file has had, so a seed added later is added once and one removed never comes back. */
  seeded?: string[]
}

export class CareersError extends Error {}

const marker = `${sep}.updater${sep}`

/** The server's folder, where .env is: the working folder, or the part of it before .updater when a release runs. */
export function serverFolder(cwd = process.cwd()): string {
  const index = `${cwd}${sep}`.indexOf(marker)
  return index < 0 ? cwd : cwd.slice(0, index)
}

/** The folder careers.json lives in. A relative CAREERS_DATA_DIR is taken from the server's folder. */
export function dataDir(env: NodeJS.ProcessEnv = process.env, cwd = process.cwd()): string {
  const chosen = env.CAREERS_DATA_DIR?.trim()
  const dir = resolve(serverFolder(cwd), chosen || 'site-data')
  if (`${dir}${sep}`.includes(marker)) throw new CareersError('CAREERS_DATA_DIR may not be inside .updater, which updates replace.')
  return dir
}

const filePath = () => join(dataDir(), 'careers.json')

const IV = 12
const TAG = 16

function seal(id: string, personal: Personal, key: Buffer): string {
  const iv = randomBytes(IV)
  const cipher = createCipheriv('aes-256-gcm', key, iv, { authTagLength: TAG })
  // The id is bound in, so a sealed blob copied onto another record fails to open.
  cipher.setAAD(Buffer.from(id))
  const body = Buffer.concat([cipher.update(JSON.stringify(personal), 'utf8'), cipher.final()])
  return Buffer.concat([iv, cipher.getAuthTag(), body]).toString('base64')
}

function unseal(id: string, sealed: string, key: Buffer): Personal | null {
  try {
    const raw = Buffer.from(sealed, 'base64')
    if (raw.length < IV + TAG) return null
    // The tag's length is fixed, so a shortened tag is refused, not checked on fewer bytes.
    const decipher = createDecipheriv('aes-256-gcm', key, raw.subarray(0, IV), { authTagLength: TAG })
    decipher.setAAD(Buffer.from(id))
    decipher.setAuthTag(raw.subarray(IV, IV + TAG))
    const text = Buffer.concat([decipher.update(raw.subarray(IV + TAG)), decipher.final()]).toString('utf8')
    return JSON.parse(text) as Personal
  } catch {
    return null
  }
}

async function load(): Promise<StoreFile> {
  let text: string
  try {
    text = await readFile(filePath(), 'utf8')
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === 'ENOENT') {
      const roles = seedRoles()
      return { version: 1, roles, applications: [], seeded: roles.map((role) => role.id) }
    }
    throw error
  }
  const parsed = JSON.parse(text) as StoreFile
  if (parsed?.version !== 1 || !Array.isArray(parsed.roles) || !Array.isArray(parsed.applications)) {
    throw new CareersError('site-data/careers.json is not a careers file this version can read.')
  }
  return parsed
}

async function save(store: StoreFile): Promise<void> {
  const path = filePath()
  await mkdir(dirname(path), { recursive: true })
  const temp = `${path}.${process.pid}.${randomUUID()}.tmp`
  try {
    const file = await open(temp, 'wx', 0o600)
    try {
      await file.writeFile(`${JSON.stringify(store, null, 2)}\n`, 'utf8')
      await file.sync()
    } finally {
      await file.close()
    }
    await rename(temp, path)
  } catch (error) {
    await rm(temp, { force: true })
    throw error
  }
}

const LOCK_STALE_MS = 30_000

/** Holds careers.json.lock while `work` runs, so two processes never write at once. */
async function withFileLock<T>(work: () => Promise<T>): Promise<T> {
  const lock = `${filePath()}.lock`
  await mkdir(dirname(lock), { recursive: true })
  for (let tries = 0; ; tries++) {
    try {
      await (await open(lock, 'wx', 0o600)).close()
      break
    } catch (error) {
      if ((error as NodeJS.ErrnoException).code !== 'EEXIST') throw error
      // A lock left by a process that died holding it.
      const age = await stat(lock).then((info) => Date.now() - info.mtimeMs, () => 0)
      if (age > LOCK_STALE_MS) await rm(lock, { force: true })
      else if (tries > 200) throw new CareersError('careers.json stayed locked for 10 seconds.')
      else await new Promise((done) => setTimeout(done, 50))
    }
  }
  try {
    return await work()
  } finally {
    await rm(lock, { force: true })
  }
}

/**
 * Brings a file from an earlier release up to date: the seed roles it has
 * never had are added (closed or open as the seed says), and a role saved
 * before billing roles existed gets its seed's, or none. True when anything
 * changed.
 */
function upgrade(store: StoreFile): boolean {
  let changed = false
  if (!Array.isArray(store.seeded) || !store.seeded.every((id) => typeof id === 'string')) {
    store.seeded = [...firstSeedIds]
    changed = true
  }
  const seeds = seedRoles()
  for (const seed of seeds) {
    if (store.seeded.includes(seed.id)) continue
    store.seeded.push(seed.id)
    if (!store.roles.some((role) => role.id === seed.id)) store.roles.push(seed)
    changed = true
  }
  for (const role of store.roles) {
    if (isBillingRole(role.billingRole)) continue
    role.billingRole = seeds.find((seed) => seed.id === role.id)?.billingRole ?? 'none'
    changed = true
  }
  return changed
}

/** Everything a read or a write tidies: the upgrade, then the sweep. True when the file should be written. */
const tidy = (store: StoreFile, now: number) => [upgrade(store), sweep(store, now)].includes(true)

/** Drops decided applications past KEEP_DAYS. True when any went. */
function sweep(store: StoreFile, now: number): boolean {
  const before = store.applications.length
  store.applications = store.applications.filter(
    (application) => !(application.decidedAt && now - Date.parse(application.decidedAt) >= KEEP_DAYS * DAY),
  )
  return store.applications.length !== before
}

// One change at a time in this process, however many copies of this module
// Next loads: each waits for the one before it.
const queueKey = Symbol.for('wslatl.careers.queue')
const holder = globalThis as typeof globalThis & { [queueKey]?: Promise<unknown> }

/** Reads the file, lets `change` edit it, sweeps, and writes it back. */
function update<T>(change: (store: StoreFile) => T): Promise<T> {
  const run = (holder[queueKey] ?? Promise.resolve()).then(() =>
    withFileLock(async () => {
      const store = await load()
      const result = change(store)
      tidy(store, Date.now())
      await save(store)
      return result
    }),
  )
  holder[queueKey] = run.catch(() => undefined)
  return run
}

/** Reads the file, sweeping (and saving) first when anything is past its time. */
async function read(): Promise<StoreFile> {
  const store = await load()
  // The copy in hand is already tidied; the update writes the same to disk.
  if (tidy(store, Date.now())) await update(() => undefined)
  return store
}

/** Runs the sweep and writes only when something went. For the daily timer. */
export async function sweepNow(): Promise<void> {
  const store = await load()
  if (tidy(store, Date.now())) await update(() => undefined)
}

// ----- Roles -----

export async function listRoles(): Promise<Role[]> {
  return (await read()).roles
}

export async function openRoles(): Promise<Role[]> {
  return (await listRoles()).filter((role) => role.open)
}

export async function saveRole(role: Omit<Role, 'id'> & { id?: string }): Promise<Role> {
  return update((store) => {
    if (role.id) {
      const index = store.roles.findIndex((existing) => existing.id === role.id)
      if (index < 0) throw new CareersError('That role no longer exists.')
      store.roles[index] = { ...role, id: role.id }
      return store.roles[index]
    }
    const created = { ...role, id: randomUUID() }
    store.roles.push(created)
    return created
  })
}

export async function deleteRole(id: string): Promise<void> {
  await update((store) => {
    store.roles = store.roles.filter((role) => role.id !== id)
  })
}

export async function moveRole(id: string, by: -1 | 1): Promise<void> {
  await update((store) => {
    const from = store.roles.findIndex((role) => role.id === id)
    const to = from + by
    if (from < 0 || to < 0 || to >= store.roles.length) return
    ;[store.roles[from], store.roles[to]] = [store.roles[to], store.roles[from]]
  })
}

// ----- Applications -----

/** Stores a checked application. The role must still be open. */
export async function addApplication(roleId: string, personal: Personal): Promise<Application> {
  const key = careersKey()
  if (!key) throw new CareersError('CAREERS_KEY is not set.')
  return update((store) => {
    const role = store.roles.find((entry) => entry.id === roleId && entry.open)
    if (!role) throw new CareersError('That role is not open.')
    const id = randomUUID()
    const stored: StoredApplication = {
      id,
      roleId,
      roleTitle: role.title.en,
      status: 'new',
      createdAt: new Date().toISOString(),
      decidedAt: null,
      sealed: seal(id, personal, key),
    }
    store.applications.push(stored)
    return openRecord(stored, key)
  })
}

function openRecord(stored: StoredApplication, key: Buffer | null): Application {
  const { sealed, ...rest } = stored
  return { ...rest, personal: key ? unseal(stored.id, sealed, key) : null }
}

/** Every application, newest first, opened with the key (personal is null when it cannot be). */
export async function listApplications(): Promise<Application[]> {
  const key = careersKey()
  return (await read()).applications.map((stored) => openRecord(stored, key)).sort((a, b) => b.createdAt.localeCompare(a.createdAt))
}

export async function getApplication(id: string): Promise<Application | null> {
  const stored = (await read()).applications.find((application) => application.id === id)
  return stored ? openRecord(stored, careersKey()) : null
}

export async function setStatus(id: string, status: ApplicationStatus): Promise<void> {
  await update((store) => {
    const application = store.applications.find((entry) => entry.id === id)
    if (!application) throw new CareersError('That application no longer exists.')
    if (application.status === status) return
    application.status = status
    application.decidedAt = status === 'accepted' || status === 'declined' ? new Date().toISOString() : null
  })
}

export async function deleteApplication(id: string): Promise<void> {
  await update((store) => {
    store.applications = store.applications.filter((application) => application.id !== id)
  })
}

/** For tests: the sweep alone. */
export const testing = { sweep, seal, unseal, upgrade }
