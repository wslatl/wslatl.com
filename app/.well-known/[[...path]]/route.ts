/**
 * /.well-known/ and everything under it but security.txt, which has a route
 * of its own beside this (a file in public/.well-known/ is served before
 * both). The kit's proxy gives these addresses no language, so without this
 * they would reach app/[locale] as if ".well-known" were one. A plain 404,
 * with nothing in it.
 */
export function GET() {
  return new Response(null, { status: 404 })
}

export const HEAD = GET
