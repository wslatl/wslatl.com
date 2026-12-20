import { admin } from '@/platform/admin/app'
import { json } from '@/platform/admin/server'
import { isId } from '@/app/admin/_careers/admin'
import { deleteApplication } from '@/lib/careers/store'

/** Deletes one application for good: { id }. */
export async function POST(request: Request) {
  const checked = await admin.signedInPost(request)
  if ('response' in checked) return checked.response
  const { id } = checked.body
  if (!isId(id)) return json({ error: 'Send an application id.' }, { status: 400 })
  await deleteApplication(id)
  return json({ ok: true, toast: 'Application deleted.', redirect: '/admin/careers' })
}
