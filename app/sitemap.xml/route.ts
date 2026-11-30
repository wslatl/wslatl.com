import sitemap from '@/lib/sitemap-entries'
import { createSitemapRoute } from '@/platform/sitemap'

// The kit's styled sitemap (platform/sitemap/README.md): the same entries as
// before, served as XML that opens in a browser as a page in the site's look.
export const { GET } = createSitemapRoute(sitemap)
