import { createHash } from 'node:crypto'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest'
import { POST } from '@/app/api/careers/apply/route'
import { firstSeedIds, seedRoles } from '@/data/careers'
import { careersKey, careersKeyProblem, checkFormToken, formToken, keyInDotEnv } from '@/lib/careers/key'
import { applicationEmail, confirmationEmail } from '@/lib/careers/notify'
import { isSolved, solve } from '@/lib/careers/proof'
import { checkRole } from '@/lib/careers/roles'
import * as store from '@/lib/careers/store'
import { billingStaffInvite } from '@/lib/careers/types'
import { checkApplication, limits } from '@/lib/careers/validate'

vi.mock('server-only', () => ({}))
// The real store, with one function a test can make fail.
vi.mock('@/lib/careers/store', async (original) => {
  const real = await original<typeof store>()
  return { ...real, addApplication: vi.fn<typeof real.addApplication>(real.addApplication) }
})

const key = Buffer.alloc(32, 7)
const keyText = key.toString('base64')
const env = (vars: Record<string, string>) => vars as unknown as NodeJS.ProcessEnv

/** The browser check worked out here, on its own: far quicker than the page's way, and a second look at the rule. */
const solved = (token: string) => {
  for (let n = 0; ; n++) if (createHash('sha256').update(`${token}:${n}`).digest().readUInt16BE() < 16) return String(n)
}

const valid = {
  roleId: 'support-agent',
  name: 'Ada Lovelace',
  email: 'ada@example.com',
  timezone: 'America/Chicago',
  discord: 'ada_l',
  experience: 'Ran a small game server for friends.',
  why: 'I like helping people.',
}

/** What is kept sealed: the form's fields but the role. */
const personal = { name: valid.name, email: valid.email, timezone: valid.timezone, discord: valid.discord, experience: valid.experience, why: valid.why }

describe('the key', () => {
  it('takes 32 bytes in base64 and nothing else', () => {
    expect(careersKey(env({ CAREERS_KEY: keyText }))?.equals(key)).toBe(true)
    expect(careersKey(env({ CAREERS_KEY: Buffer.alloc(16).toString('base64') }))).toBeNull()
    expect(careersKey(env({}))).toBeNull()
    expect(careersKeyProblem(env({}))).toMatch(/not set/)
    expect(careersKeyProblem(env({ CAREERS_KEY: 'short' }))).toMatch(/not 32 bytes/)
    expect(careersKeyProblem(env({ CAREERS_KEY: keyText }))).toBeNull()
  })

  it('tells a script (too fast, or not ours) from a page left open over a day', () => {
    const drawn = 1_000_000_000_000
    const token = formToken(key, drawn)
    expect(checkFormToken(key, token, drawn + 1000)).toBe('bad')
    expect(checkFormToken(key, token, drawn + 5000)).toBe('ok')
    expect(checkFormToken(key, token, drawn + 25 * 60 * 60 * 1000)).toBe('old')
    expect(checkFormToken(Buffer.alloc(32, 8), token, drawn + 5000)).toBe('bad')
    expect(checkFormToken(key, `${drawn - 10_000}.${token.split('.')[1]}`, drawn + 5000)).toBe('bad')
    // The same token written another way would count as another page.
    const [at, mac] = token.split('.')
    for (const other of [`${token}.1`, `0${token}`, `+${token}`, ` ${token}`, `1e12.${mac}`, `${at}.${mac}=`]) expect(checkFormToken(key, other, drawn + 5000), other).toBe('bad')
    expect(checkFormToken(key, undefined)).toBe('bad')
    expect(checkFormToken(key, 'x'.repeat(500))).toBe('bad')
  })

  it('notices the key written in .env', async () => {
    const folder = mkdtempSync(join(tmpdir(), 'careers-env-'))
    expect(await keyInDotEnv(folder)).toBe(false)
    writeFileSync(join(folder, '.env'), 'ADMIN_SESSION_SECRET=x\n# CAREERS_KEY=\nCAREERS_KEY=\n')
    expect(await keyInDotEnv(folder)).toBe(false)
    writeFileSync(join(folder, '.env'), `CAREERS_KEY=${keyText}\n`)
    expect(await keyInDotEnv(folder)).toBe(true)
    rmSync(folder, { recursive: true, force: true })
  })
})

describe('the browser check', () => {
  it('takes the answer worked out for this token, and no other', async () => {
    const token = formToken(key)
    const proof = await solve(token)
    expect(proof).toBe(solved(token))
    expect(await isSolved(token, proof)).toBe(true)
    expect(await isSolved(formToken(key, 1_000_000_000_000), proof)).toBe(false)
    for (const made of [undefined, '', '-1', '1e3', ` ${proof}`, `0${proof}`, '9'.repeat(400), [proof]]) expect(await isSolved(token, made), String(made).slice(0, 20)).toBe(false)
  })

  it('takes thousands of tries, so a guess does not pass', async () => {
    const token = formToken(key, 1_000_000_000_000)
    const passed = (await Promise.all(Array.from({ length: 2000 }, (_, n) => isSolved(token, String(n))))).filter(Boolean)
    expect(passed.length).toBeLessThan(8)
  })
})

describe('checking an application', () => {
  const roles = ['support-agent']

  it('takes a valid one, cleaned', () => {
    // A right-to-left override, which could make a name read backwards.
    const override = String.fromCodePoint(0x202e)
    const checked = checkApplication({ ...valid, name: `  Ada${override}  Lovelace `, experience: 'line one\r\nline two' }, roles)
    expect(checked).toEqual({ ok: true, roleId: 'support-agent', personal: { ...personal, name: 'Ada Lovelace', experience: 'line one\nline two' } })
  })

  it('lets Discord be left out, and nothing else', () => {
    expect(checkApplication({ ...valid, discord: '' }, roles).ok).toBe(true)
    expect(checkApplication({}, roles)).toEqual({
      ok: false,
      errors: { roleId: 'required', name: 'required', email: 'required', timezone: 'required', experience: 'required', why: 'required' },
    })
  })

  it('refuses a closed role, an unknown zone, a bad address and anything too long', () => {
    const checked = checkApplication(
      { ...valid, roleId: 'made-up', timezone: 'Mars/Olympus', email: 'a@b', why: 'x'.repeat(limits.why + 1), discord: 'd'.repeat(limits.discord + 1) },
      roles,
    )
    expect(checked).toEqual({ ok: false, errors: { roleId: 'choice', timezone: 'choice', email: 'email', why: 'tooLong', discord: 'tooLong' } })
  })

  it('takes one address as one recipient only', () => {
    for (const email of ['postmaster,x@evil.example', 'a<b>@x.example', 'x"y@z.example', 'a;b@x.example', 'a@[127.0.0.1]']) {
      expect(checkApplication({ ...valid, email }, roles), email).toEqual({ ok: false, errors: { email: 'email' } })
    }
    expect(checkApplication({ ...valid, email: 'a.b+c@mail.co.uk' }, roles).ok).toBe(true)
  })

  it('treats anything that is not text as empty', () => {
    expect(checkApplication({ ...valid, name: ['Ada'], why: { a: 1 } }, roles)).toEqual({ ok: false, errors: { name: 'required', why: 'required' } })
  })
})

describe('checking a role', () => {
  it('needs English, falls back for the rest, and keeps dashes out', () => {
    expect(checkRole({ open: true, billingRole: 'support_trial', 'title.en': 'Helper', 'summary.en': 'Helps.', 'title.es': ' ' })).toEqual({
      ok: true,
      role: { open: true, billingRole: 'support_trial', title: { en: 'Helper' }, summary: { en: 'Helps.' } },
    })
    const emDash = String.fromCodePoint(0x2014)
    expect(checkRole({ billingRole: 'admin', 'title.en': '', 'summary.en': `A ${emDash} B` })).toEqual({
      ok: false,
      errors: { 'title.en': 'English is required.', 'summary.en': expect.stringMatching(/em dash/), billingRole: 'Choose one from the list.' },
    })
  })
})

describe('the billing invite link', () => {
  it('names the role and nothing else', () => {
    expect(billingStaffInvite('support_trial')).toBe('https://billing.wslatl.com/admin/configuration/staff?invite=support_trial')
    expect(new URL(billingStaffInvite('provisioning_trainee')).searchParams.toString()).toBe('invite=provisioning_trainee')
  })
})

describe('where the data lives', () => {
  it('is beside .env in the server folder, never inside a release', () => {
    const root = join(tmpdir(), 'server')
    const release = join(root, '.updater', 'releases', 'v1.6.12')
    expect(store.serverFolder(release)).toBe(root)
    expect(store.dataDir(env({}), release)).toBe(join(root, 'site-data'))
    expect(store.dataDir(env({}), root)).toBe(join(root, 'site-data'))
    // A relative folder is taken from the server's folder, never the release's.
    expect(store.dataDir(env({ CAREERS_DATA_DIR: 'elsewhere' }), release)).toBe(join(root, 'elsewhere'))
    expect(() => store.dataDir(env({ CAREERS_DATA_DIR: join(root, '.updater', 'x') }), root)).toThrow(/inside \.updater/)
    expect(() => store.dataDir(env({ CAREERS_DATA_DIR: '.updater' }), release)).toThrow(/inside \.updater/)
  })
})

describe('the store and the form', () => {
  let dir: string
  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 'careers-'))
    vi.stubEnv('CAREERS_DATA_DIR', dir)
    vi.stubEnv('CAREERS_KEY', keyText)
  })
  beforeEach(() => rmSync(join(dir, 'careers.json'), { force: true }))
  afterAll(() => {
    vi.unstubAllEnvs()
    rmSync(dir, { recursive: true, force: true })
  })

  it('starts with every seed role, never says whether one is paid, and keeps the money role closed', async () => {
    const roles = await store.listRoles()
    expect(roles.map((role) => role.id)).toEqual([
      'community-support',
      'support-agent',
      'provisioning-trainee',
      'sales-onboarding',
      'marketing-social',
      'web-designer',
      'guide-writer',
      'billing-assistant',
    ])
    expect(JSON.stringify(seedRoles())).not.toMatch(/\b(paid|unpaid|volunteer|salary|wage)\b/i)
    expect(roles.find((role) => role.id === 'billing-assistant')).toMatchObject({ open: false, billingRole: 'none' })
    expect(Object.fromEntries(roles.map((role) => [role.id, role.billingRole]))).toMatchObject({
      'community-support': 'none',
      'support-agent': 'support_trial',
      'provisioning-trainee': 'provisioning_trainee',
      'sales-onboarding': 'support_trial',
    })
    for (const role of seedRoles()) for (const text of [role.title, role.summary]) expect(Object.keys(text), role.id).toEqual(['en', 'es', 'fr', 'de', 'pt'])
  })

  it('brings a 1.6.12 file up to date once, without bringing back a role the owner removed', () => {
    const [community, , trainee] = seedRoles()
    const strip = (role: typeof community) => Object.fromEntries(Object.entries(role).filter(([name]) => name !== 'billingRole'))
    const own = { id: 'own-role', open: true, title: { en: 'Own' }, summary: { en: 'Own role.' } }
    // As 1.6.12 wrote it: no seed list, no billing roles, and the owner had removed support-agent.
    const file = { version: 1 as const, roles: [strip(community), strip(trainee), own], applications: [] } as unknown as Parameters<typeof store.testing.upgrade>[0]
    expect(store.testing.upgrade(file)).toBe(true)
    expect(file.roles.map((role) => role.id)).toEqual(['community-support', 'provisioning-trainee', 'own-role', 'sales-onboarding', 'marketing-social', 'web-designer', 'guide-writer', 'billing-assistant'])
    expect(file.roles.map((role) => role.billingRole)).toEqual(['none', 'provisioning_trainee', 'none', 'support_trial', 'none', 'none', 'none', 'none'])
    expect(file.seeded).toEqual([...firstSeedIds, 'sales-onboarding', 'marketing-social', 'web-designer', 'guide-writer', 'billing-assistant'])
    // A hand-edited list that is not one is taken as missing, never a crash.
    const damaged = { version: 1 as const, roles: [], applications: [], seeded: {} } as unknown as Parameters<typeof store.testing.upgrade>[0]
    expect(store.testing.upgrade(damaged)).toBe(true)
    expect(damaged.seeded).toContain('billing-assistant')
    // A second read changes nothing, and a removed new seed stays removed.
    file.roles = file.roles.filter((role) => role.id !== 'web-designer')
    expect(store.testing.upgrade(file)).toBe(false)
    expect(file.roles.some((role) => role.id === 'web-designer')).toBe(false)
  })

  it('keeps personal fields sealed on disk and opens them with the key', async () => {
    const added = await store.addApplication('support-agent', { ...personal, name: 'Grace Hopper' })
    const onDisk = readFileSync(join(dir, 'careers.json'), 'utf8')
    expect(onDisk).not.toContain('Grace')
    expect(onDisk).not.toContain('example.com')
    expect((await store.getApplication(added.id))?.personal?.name).toBe('Grace Hopper')
    vi.stubEnv('CAREERS_KEY', Buffer.alloc(32, 9).toString('base64'))
    expect((await store.getApplication(added.id))?.personal).toBeNull()
    vi.stubEnv('CAREERS_KEY', keyText)
  })

  it('keeps every write when many come at once', async () => {
    await Promise.all(Array.from({ length: 12 }, () => store.addApplication('support-agent', personal)))
    expect(await store.listApplications()).toHaveLength(12)
  })

  it('refuses a role that is closed or gone', async () => {
    const [first] = await store.listRoles()
    await store.saveRole({ ...first, open: false })
    await expect(store.addApplication(first.id, personal)).rejects.toThrow(/not open/)
    await expect(store.addApplication('gone', personal)).rejects.toThrow(/not open/)
  })

  it('deletes a decided application 90 days after the decision, and keeps open ones', () => {
    const day = 24 * 60 * 60 * 1000
    const now = Date.parse('2027-06-01T00:00:00Z')
    const at = (days: number) => new Date(now - days * day).toISOString()
    const file = {
      version: 1 as const,
      roles: [],
      applications: [
        { id: 'a', roleId: 'r', roleTitle: 'R', status: 'declined' as const, createdAt: at(200), decidedAt: at(90), sealed: '' },
        { id: 'b', roleId: 'r', roleTitle: 'R', status: 'accepted' as const, createdAt: at(200), decidedAt: at(89), sealed: '' },
        { id: 'c', roleId: 'r', roleTitle: 'R', status: 'reviewing' as const, createdAt: at(400), decidedAt: null, sealed: '' },
      ],
    }
    expect(store.testing.sweep(file, now)).toBe(true)
    expect(file.applications.map((application) => application.id)).toEqual(['b', 'c'])
  })

  it('sets the decision time when accepted or declined, and clears it when reopened', async () => {
    const added = await store.addApplication('support-agent', personal)
    await store.setStatus(added.id, 'declined')
    expect((await store.getApplication(added.id))?.decidedAt).not.toBeNull()
    await store.setStatus(added.id, 'reviewing')
    expect((await store.getApplication(added.id))?.decidedAt).toBeNull()
    await store.deleteApplication(added.id)
    expect(await store.getApplication(added.id)).toBeNull()
  })

  it('binds each sealed blob to its own record, with a full-length tag', () => {
    const sealed = store.testing.seal('one', personal, key)
    expect(store.testing.unseal('one', sealed, key)).toEqual(personal)
    expect(store.testing.unseal('two', sealed, key)).toBeNull()
    const raw = Buffer.from(sealed, 'base64')
    // The same record with its tag cut to 4 bytes is refused, not checked on fewer bytes.
    expect(store.testing.unseal('one', Buffer.concat([raw.subarray(0, 16), raw.subarray(28)]).toString('base64'), key)).toBeNull()
  })

  describe('the form route', () => {
    let address = 0
    const send = (fields: Record<string, string>, headers: Record<string, string> = {}) =>
      POST(
        new Request('https://wslatl.com/api/careers/apply', {
          method: 'POST',
          headers: {
            Origin: 'https://wslatl.com',
            'Sec-Fetch-Site': 'same-origin',
            'Content-Type': 'application/x-www-form-urlencoded',
            // A fresh address for each test, so the per-address limit is the test's own.
            'CF-Connecting-IP': `203.0.113.${(address % 250) + 1}`,
            ...headers,
          },
          body: new URLSearchParams(fields),
        }),
      )
    // As a browser sends it: a page of its own each time, with its check worked out.
    let page = 0
    const form = (extra: Record<string, string> = {}) => {
      const token = extra.token ?? formToken(key, Date.now() - 10_000 - page++)
      return { ...valid, locale: 'es', token, proof: solved(token), leave_blank: '', ...extra }
    }
    beforeEach(() => {
      address++
    })

    it('stores a real application and sends the browser back with only the outcome', async () => {
      const response = await send(form())
      expect(response.status).toBe(303)
      expect(response.headers.get('location')).toBe('https://wslatl.com/es/careers?sent=1#apply')
      expect(await store.listApplications()).toHaveLength(1)
    })

    it('answers JSON to the page script, with the fields it refused', async () => {
      const response = await send(form({ email: 'a@b', why: '' }), { Accept: 'application/json' })
      expect(response.status).toBe(422)
      expect(await response.json()).toEqual({ ok: false, outcome: 'invalid', errors: { email: 'email', why: 'required' } })
      expect(await store.listApplications()).toHaveLength(0)
    })

    it('tells a filled trap or a too-fast form it was sent, and keeps nothing', async () => {
      const tries: Record<string, string>[] = [{ leave_blank: 'http://spam.example' }, { token: formToken(key) }, { token: 'made.up' }]
      for (const extra of tries) {
        const response = await send(form(extra))
        expect(response.headers.get('location'), JSON.stringify(extra)).toContain('sent=1')
      }
      expect(await store.listApplications()).toHaveLength(0)
    })

    it('refuses a form whose browser check is missing or made up, and keeps nothing', async () => {
      const tries: Record<string, string>[] = [{ proof: '' }, { proof: 'made up' }]
      for (const extra of tries) {
        const response = await send(form(extra), { Accept: 'application/json' })
        expect(response.status).toBe(403)
        expect(await response.json()).toEqual({ ok: false, outcome: 'refused' })
      }
      expect(await store.listApplications()).toHaveLength(0)
    })

    it('takes one application from each page, however many addresses send it', async () => {
      const fields = form()
      const from = (n: number) => send(fields, { 'CF-Connecting-IP': `198.51.100.${n}` })
      // At the same moment too, not only one after the other.
      const answers = (await Promise.all([from(1), from(2), from(3)])).map((response) => new URL(response.headers.get('location') ?? '').search)
      expect(answers.toSorted()).toEqual(['?error=expired', '?error=expired', '?sent=1'])
      expect((await from(4)).headers.get('location')).toContain('error=expired')
      expect(await store.listApplications()).toHaveLength(1)
    })

    it('lets a page send again after a field was refused', async () => {
      const fields = form()
      expect((await send({ ...fields, email: 'nope' })).headers.get('location')).toContain('error=invalid')
      expect((await send(fields)).headers.get('location')).toContain('sent=1')
    })

    it('lets a page send again after the store failed', async () => {
      vi.spyOn(console, 'error').mockImplementationOnce(() => {})
      vi.mocked(store.addApplication).mockRejectedValueOnce(new store.CareersError('The disk is full.'))
      const fields = form()
      expect((await send(fields)).headers.get('location')).toContain('error=closed')
      expect((await send(fields)).headers.get('location')).toContain('sent=1')
    })

    it('asks a page left open over a day to reload', async () => {
      const response = await send(form({ token: formToken(key, Date.now() - 25 * 60 * 60 * 1000) }))
      expect(response.headers.get('location')).toContain('error=expired')
    })

    it('refuses another site, another type, and a body past its size', async () => {
      expect((await send(form(), { Origin: 'https://evil.example', 'Sec-Fetch-Site': 'cross-site' })).headers.get('location')).toContain('error=refused')
      expect((await send(form(), { 'Content-Type': 'text/plain' })).headers.get('location')).toContain('error=refused')
      expect((await send(form({ why: 'x'.repeat(200_000) }))).headers.get('location')).toContain('error=invalid')
      expect(await store.listApplications()).toHaveLength(0)
    })

    it('limits one address to 5 an hour, and gives back the ones it refused as invalid', async () => {
      for (let i = 0; i < 6; i++) expect((await send(form({ email: 'nope' }))).headers.get('location')).toContain('error=invalid')
      for (let i = 0; i < 5; i++) expect((await send(form())).headers.get('location')).toContain('sent=1')
      const sixth = await send(form())
      expect(sixth.headers.get('location')).toContain('error=busy')
      expect(Number(sixth.headers.get('retry-after'))).toBeGreaterThan(0)
    })

    it('lets a page send again once the hour is over for everyone', async () => {
      vi.useFakeTimers({ toFake: ['Date'] })
      try {
        // An hour later, so the limit for everyone is this test's own.
        vi.setSystemTime(Date.now() + 61 * 60 * 1000)
        for (let i = 0; i < 30; i++) expect((await send(form(), { 'CF-Connecting-IP': `192.0.2.${i}` })).headers.get('location')).toContain('sent=1')
        const fields = form()
        expect((await send(fields)).headers.get('location')).toContain('error=busy')
        vi.setSystemTime(Date.now() + 61 * 60 * 1000)
        expect((await send(fields)).headers.get('location')).toContain('sent=1')
      } finally {
        vi.useRealTimers()
      }
    })

    it('says applications are closed without the key, and keeps nothing', async () => {
      vi.stubEnv('CAREERS_KEY', '')
      expect((await send(form())).headers.get('location')).toContain('error=closed')
      vi.stubEnv('CAREERS_KEY', keyText)
      expect(await store.listApplications()).toHaveLength(0)
    })
  })
})

describe('the email to the applicant', () => {
  it('is in their language and holds nothing they typed', () => {
    const { subject, html, text } = confirmationEmail('Agente de soporte (tickets)', 'es')
    expect(subject).toBe('Recibimos tu solicitud: Agente de soporte (tickets)')
    expect(text).toContain('Si no te postulaste')
    expect(html).toContain('/es/legal/privacy')
    for (const field of [valid.name, valid.email, valid.experience, valid.why]) expect(html + text).not.toContain(field)
  })

  it('escapes the role title the owner set', () => {
    expect(confirmationEmail('<script>x</script>', 'en').html).not.toContain('<script>x')
  })
})

describe('the email to the owner', () => {
  it('escapes what the applicant typed, and holds only the role and the name', () => {
    const { html, text, subject } = applicationEmail({ id: 'abc', roleTitle: 'Support agent (tickets)' }, '<img src=x onerror=alert(1)>')
    expect(html).not.toContain('<img src=x')
    expect(html).toContain('&lt;img src=x')
    expect(subject).toBe('New application: Support agent (tickets)')
    expect(html).toContain('/admin/careers/abc')
    for (const field of [valid.email, valid.experience, valid.why]) expect(text).not.toContain(field)
  })
})
