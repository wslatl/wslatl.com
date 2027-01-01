import { admin } from '@/platform/admin/app'
import { adminLog, json } from '@/platform/admin/server'
import { isId } from '@/app/admin/_careers/admin'
import { checkRole } from '@/lib/careers/roles'
import { CareersError, saveRole } from '@/lib/careers/store'

/** Adds a role, or saves one (?id=): the role form's { values }. */
export async function POST(request: Request) {
  const checked = await admin.signedInPost(request, { maxBytes: 16 * 1024 })
  if ('response' in checked) return checked.response
  const id = new URL(request.url).searchParams.get('id')
  if (id !== null && !isId(id)) return json({ error: 'That role does not exist.' }, { status: 404 })
  const { values } = checked.body
  if (typeof values !== 'object' || values === null || Array.isArray(values)) return json({ error: 'Send the form.' }, { status: 400 })
  const role = checkRole(values as Record<string, unknown>)
  if (!role.ok) return json({ errors: role.errors }, { status: 422 })
  try {
    await saveRole({ ...role.role, ...(id ? { id } : {}) })
  } catch (error) {
    if (error instanceof CareersError) return json({ error: error.message }, { status: 404 })
    throw error
  }
  adminLog(`${checked.user.name} ${id ? `saved role ${id}` : 'added a role'}`)
  return json({ ok: true, message: id ? 'Role saved.' : 'Role added.' })
}
