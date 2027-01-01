import { admin } from '@/platform/admin/app'
import { adminLog, json } from '@/platform/admin/server'
import { isId } from '@/app/admin/_careers/admin'
import { deleteApplication } from '@/lib/careers/store'

/** Deletes one application for good: { id }. There is no way back, so an editor in WSLATL Access may not. */
export async function POST(request: Request) {
  const checked = await admin.signedInPost(request)
  if ('response' in checked) return checked.response
  if (!checked.user.mayUpdate) return json({ error: 'Your account cannot delete applications.' }, { status: 403 })
  const { id } = checked.body
  if (!isId(id)) return json({ error: 'Send an application id.' }, { status: 400 })
  await deleteApplication(id)
  // Its id alone: nothing about the applicant goes in the log.
  adminLog(`${checked.user.name} deleted application ${id}`)
  return json({ ok: true, toast: 'Application deleted.', redirect: '/admin/careers' })
}
