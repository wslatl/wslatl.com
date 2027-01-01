import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import ApplicationPage from '@/app/admin/(signed-in)/careers/[id]/page'
import { POST as adoptUpdater } from '@/app/admin/api/adopt-updater/route'
import { POST as remove } from '@/app/admin/api/careers/delete/route'
import { POST as role } from '@/app/admin/api/careers/role/route'
import { POST as roleDelete } from '@/app/admin/api/careers/role-delete/route'
import { POST as roleMove } from '@/app/admin/api/careers/role-move/route'
import { POST as status } from '@/app/admin/api/careers/status/route'
import { GET as toAccess, POST as withPassword } from '@/app/admin/api/login/route'
import { POST as update } from '@/app/admin/api/update/route'
import * as store from '@/lib/careers/store'
import { adminHash } from './attack/admin-hash'

/** Who may do what in the admin on WSLATL Access, against a pretend Access, and the shared password without it. */
vi.mock('server-only', () => ({}))
// A page reads who asks from next/headers.
const incoming = vi.hoisted(() => ({ headers: new Headers() }))
vi.mock('next/headers', () => ({ headers: async () => incoming.headers }))
vi.mock('next/server', async (original) => ({ ...(await original<typeof import('next/server')>()), connection: async () => {} }))
// Signing in with the password runs a deliberately slow scrypt.
vi.setConfig({ testTimeout: 30_000 })

const site = 'https://wslatl.com'
const accessUrl = 'https://access.wslatl.com'
const accessSecret = 's'.repeat(43)
const password = 'the shared password of this test'
let dir = ''
let log: string[] = []

beforeAll(() => {
  dir = mkdtempSync(join(tmpdir(), 'careers-access-'))
  const { passwordHash, secret } = adminHash(password)
  for (const [name, value] of Object.entries({
    CAREERS_DATA_DIR: dir,
    CAREERS_KEY: Buffer.alloc(32, 7).toString('base64'),
    ADMIN_PASSWORD_HASH: passwordHash,
    ADMIN_SESSION_SECRET: secret,
    GITHUB_TOKEN: '',
    UPDATER_DIR: join(dir, '.updater'),
    ACCESS_CLIENT_ID: 'site',
    ACCESS_CLIENT_SECRET: accessSecret,
  })) {
    vi.stubEnv(name, value)
  }
  // The pretend Access: the code is the role, and so is the token it gives for it.
  vi.stubGlobal('fetch', async (address: string, { body }: { body: URLSearchParams }) =>
    Response.json(
      address === `${accessUrl}/oauth/token`
        ? { access_token: body.get('code')!.padEnd(43, '-') }
        : { active: true, username: `${body.get('token')!.replace(/-+$/, '')}@example.com`, role: body.get('token')!.replace(/-+$/, '') },
    ),
  )
})
beforeEach(() => {
  vi.stubEnv('ACCESS_URL', accessUrl)
  log = []
  vi.spyOn(console, 'log').mockImplementation((line) => void log.push(String(line)))
})
afterAll(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
  vi.restoreAllMocks()
  rmSync(dir, { recursive: true, force: true })
})

/** The cookie of this name a response sets, as the name=value pair to send back, or ''. */
const cookieIn = (response: Response, name: string) => response.headers.getSetCookie().find((cookie) => cookie.startsWith(`${name}=`))?.split(';')[0] ?? ''

/** Signs in through Access as someone with this role here, and gives back the session cookie. */
async function signIn(as: 'editor' | 'admin'): Promise<string> {
  const start = await toAccess(new Request(`${site}/admin/api/login`))
  const state = new URL(start.headers.get('location')!).searchParams.get('state')
  const back = await toAccess(new Request(`${site}/admin/api/login?code=${as}&state=${state}`, { headers: { cookie: cookieIn(start, '__Host-wslatl_access_flow') } }))
  return cookieIn(back, '__Host-wslatl_access')
}

const post = (cookie: string, body: object = {}, query = '') =>
  new Request(`${site}/admin/api/x${query}`, {
    method: 'POST',
    headers: { host: 'wslatl.com', origin: site, 'content-type': 'application/json', cookie },
    body: JSON.stringify(body),
  })

const apply = async () => {
  const [first] = await store.openRoles()
  return (await store.addApplication(first.id, { name: 'Ann Applicant', email: 'ann@example.com', timezone: 'UTC', discord: 'ann.d', experience: 'Some', why: 'Because' })).id
}

describe('on WSLATL Access', () => {
  it('an editor decides on an application and cannot delete it, and an admin can', async () => {
    const id = await apply()
    const [editor, admin] = [await signIn('editor'), await signIn('admin')]
    expect((await status(post(editor, { id, status: 'accepted' }))).status).toBe(200)
    expect((await remove(post(editor, { id }))).status).toBe(403)
    expect((await store.getApplication(id))?.status).toBe('accepted')

    expect((await remove(post(admin, { id }))).status).toBe(200)
    expect(await store.getApplication(id)).toBeNull()

    const lines = log.join('\n')
    expect(lines).toContain(`editor@example.com marked application ${id} accepted`)
    expect(lines).toContain(`admin@example.com deleted application ${id}`)
    expect(lines).not.toMatch(/editor@example\.com deleted|Ann|ann[@.]/)
    expect(lines).not.toContain(accessSecret)
  })

  it('only an admin is shown the button that deletes one', async () => {
    const id = await apply()
    const shown = async (cookie: string) => {
      incoming.headers = new Headers({ cookie })
      return JSON.stringify(await ApplicationPage({ params: Promise.resolve({ id }) }))
    }
    const [editor, admin] = [await shown(await signIn('editor')), await shown(await signIn('admin'))]
    for (const page of [editor, admin]) expect(page).toContain('/admin/api/careers/status')
    expect(editor).not.toContain('/admin/api/careers/delete')
    expect(admin).toContain('/admin/api/careers/delete')
  })

  it('an editor looks after the open roles, and the log says who did what', async () => {
    const editor = await signIn('editor')
    const values = { 'title.en': 'Writer', 'summary.en': 'Writes guides.', open: true, billingRole: 'none' }
    expect((await role(post(editor, { values }))).status).toBe(200)
    const { id } = (await store.listRoles()).at(-1)!
    expect((await role(post(editor, { values }, `?id=${id}`))).status).toBe(200)
    expect((await roleMove(post(editor, { id, by: -1 }))).status).toBe(200)
    expect((await store.listRoles()).at(-2)?.id).toBe(id)
    expect((await roleDelete(post(editor, { id }))).status).toBe(200)
    expect((await store.listRoles()).some((one) => one.id === id)).toBe(false)
    for (const did of ['added a role', `saved role ${id}`, `moved role ${id} up`, `removed role ${id}`]) expect(log.join('\n')).toContain(`editor@example.com ${did}`)
  })

  it('an editor cannot install an update or copy the updater, and an admin gets past that check', async () => {
    const [editor, admin] = [await signIn('editor'), await signIn('admin')]
    for (const route of [update, adoptUpdater]) {
      expect((await route(post(editor))).status).toBe(403)
      // Updates are off in this test, which is only said to someone who may install them.
      expect((await route(post(admin))).status).toBe(503)
    }
  })

  it('nobody signed in changes anything', async () => {
    const id = await apply()
    for (const route of [status, remove, role, roleMove, roleDelete]) expect((await route(post('', { id, status: 'declined' }))).status).toBe(401)
    expect((await store.getApplication(id))?.status).toBe('new')
  })
})

describe('the shared password', () => {
  it('signs in and does everything until ACCESS_URL is set, nothing while it is, and works again once it is emptied', async () => {
    const id = await apply()
    vi.stubEnv('ACCESS_URL', '')
    const signedIn = await withPassword(post('', { password }))
    expect(signedIn.status).toBe(200)
    const session = cookieIn(signedIn, '__Host-wslatl_admin')
    expect((await status(post(session, { id, status: 'reviewing' }))).status).toBe(200)

    vi.stubEnv('ACCESS_URL', accessUrl)
    expect((await withPassword(post('', { password }))).status).toBe(404)
    expect((await remove(post(session, { id }))).status).toBe(401)
    const throughAccess = await signIn('admin')

    vi.stubEnv('ACCESS_URL', '')
    expect((await withPassword(post('', { password }))).status).toBe(200)
    expect((await remove(post(throughAccess, { id }))).status).toBe(401)
    expect((await remove(post(session, { id }))).status).toBe(200)
    expect(log.join('\n')).toContain(`admin deleted application ${id}`)
  })
})
