import platform from '@/platform.config.mjs'
import { createSecurityTxtRoute } from '@/platform/lib/security-txt'

/** Where to report a security problem. For each request, so the date it runs out on is always ahead. */
export const dynamic = 'force-dynamic'
export const { GET } = createSecurityTxtRoute({ url: platform.url })
