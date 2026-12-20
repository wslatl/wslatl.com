import { admin } from '@/platform/admin/app'
import { json } from '@/platform/admin/server'
import { isId } from '@/app/admin/_careers/admin'
import { moveRole } from '@/lib/careers/store'

/** Moves a role one place up or down the list: { id, by: -1 | 1 }. */
export async function POST(request: Request) {
  const checked = await admin.signedInPost(request)
  if ('response' in checked) return checked.response
  const { id, by } = checked.body
  if (!isId(id) || (by !== -1 && by !== 1)) return json({ error: 'Send a role id and a direction.' }, { status: 400 })
  await moveRole(id, by)
  return json({ ok: true })
}
