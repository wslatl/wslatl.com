/**
 * The careers form's browser check: a small sum the visitor's browser does in
 * the background, so a script that fills in and posts any form it finds is
 * refused. It asks nothing of the visitor and nothing of another company.
 *
 * The browser looks for a number that, hashed with the page's own signed
 * token, starts with 12 zero bits: about 4,000 tries for it, one for the
 * server to check. Having to do it at all is what stops a bot, not the size
 * of the sum, so it is small enough for an old phone. The token works for
 * one application (the form's route).
 *
 * shortcut: a real browser driven by a script passes, and so does one written for this form, put Cloudflare Turnstile here if those come.
 */
export async function isSolved(token: string, proof: unknown): Promise<boolean> {
  if (typeof proof !== 'string' || !/^(0|[1-9]\d{0,8})$/.test(proof)) return false
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`${token}:${proof}`)))
  return hash[0] === 0 && hash[1] < 16
}

export async function solve(token: string): Promise<string> {
  // 64 at a time: quicker than one by one, and short enough that typing never waits.
  for (let from = 0; ; from += 64) {
    const found = (await Promise.all(Array.from({ length: 64 }, (_, i) => isSolved(token, String(from + i))))).indexOf(true)
    if (found >= 0) return String(from + found)
  }
}
