import { admin } from '@/platform/admin/app'
import { adminLog, json } from '@/platform/admin/server'
import { isId, isStatus, statusSet } from '@/app/admin/_careers/admin'
import { CareersError, setStatus } from '@/lib/careers/store'

/** Sets an application's status: { id, status }. */
export async function POST(request: Request) {
  const checked = await admin.signedInPost(request)
  if ('response' in checked) return checked.response
  const { id, status } = checked.body
  if (!isId(id) || !isStatus(status)) return json({ error: 'Send an application id and a status.' }, { status: 400 })
  try {
    await setStatus(id, status)
  } catch (error) {
    if (error instanceof CareersError) return json({ error: error.message }, { status: 404 })
    throw error
  }
  adminLog(`${checked.user.name} marked application ${id} ${status}`)
  return json({ ok: true, toast: `Marked ${statusSet[status].label.toLowerCase()}.` })
}
