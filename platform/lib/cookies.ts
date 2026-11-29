/**
 * Every value of one cookie in a Cookie header, in the order the browser
 * sent them, the first `most` of them. A browser sends one cookie per name
 * it holds for this address, the one set for the longest path first, so
 * two of the same name means one was set somewhere else: under another
 * path, or for the whole domain by a site beside this one.
 */
export function readCookies(header: string | null, name: string, most = 10): string[] {
  const found: string[] = []
  if (!header) return found
  for (const part of header.split(';')) {
    if (found.length >= most) break
    const at = part.indexOf('=')
    if (at === -1 || part.slice(0, at).trim() !== name) continue
    let value = part.slice(at + 1).trim()
    if (value.length >= 2 && value.startsWith('"') && value.endsWith('"')) value = value.slice(1, -1)
    try {
      found.push(decodeURIComponent(value))
    } catch {
      found.push(value)
    }
  }
  return found
}

/**
 * One cookie from a Cookie header, or undefined. The first one of that
 * name wins: the browser sends the one set for the longest path first.
 */
export function readCookie(header: string | null, name: string): string | undefined {
  return readCookies(header, name, 1)[0]
}
