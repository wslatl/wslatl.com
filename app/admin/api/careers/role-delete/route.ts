import { admin } from '@/platform/admin/app'
import { adminLog, json } from '@/platform/admin/server'
import { isId } from '@/app/admin/_careers/admin'
import { deleteRole } from '@/lib/careers/store'

/** Removes a role: { id }. Applications sent for it keep its name. */
export async function POST(request: Request) {
  const checked = await admin.signedInPost(request)
  if ('response' in checked) return checked.response
  const { id } = checked.body
  if (!isId(id)) return json({ error: 'Send a role id.' }, { status: 400 })
  await deleteRole(id)
  adminLog(`${checked.user.name} removed role ${id}`)
  return json({ ok: true, toast: 'Role removed.' })
}
