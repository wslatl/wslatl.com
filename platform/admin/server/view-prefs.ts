import 'server-only'
import { cookies } from 'next/headers'
import { parseView, viewCookie, type ViewPref } from '../ui/data/view'

/**
 * One table's or editor's view preferences for this request, from the
 * browser's __Secure-admin_view cookie (the admin UI spec, 5.4), so hidden
 * columns, the editor's split and its folded details are right from the
 * first paint. Outside a request, as in a test, there are none.
 */
export async function viewPref(id: string | undefined): Promise<ViewPref> {
  if (!id) return {}
  try {
    const jar = await cookies()
    return parseView(jar.get(viewCookie)?.value)[id] ?? {}
  } catch {
    return {}
  }
}
