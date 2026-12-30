import { buildLlmsText } from '@/lib/llms-text'

/**
 * /llms.txt: the site in short for AI assistants (llmstxt.org). Written once,
 * when the site is built, from the same data the pages use. It is listed in
 * rootFiles in i18n/routing.ts, so proxy.ts does not give it a language.
 */
export const dynamic = 'force-static'

export function GET() {
  return new Response(buildLlmsText(), {
    headers: {
      'Content-Type': 'text/plain; charset=utf-8',
      // As short as /company.json: a price changes with the next deploy.
      'Cache-Control': 'public, max-age=3600, s-maxage=3600',
    },
  })
}
