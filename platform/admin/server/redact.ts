import 'server-only'

/**
 * What a remote server says back goes through this before it reaches the
 * browser or the log (the admin UI spec, 4.21 and 4.25): a test's reply
 * (an SMTP transcript, an HTTP error body) can carry a secret it was given,
 * and an SMTP AUTH PLAIN line carries the password in base64 beside the
 * user name. Every secret is taken out in clear, URL-encoded, and in
 * base64 and base64url, with or without its padding; and any base64 word
 * that decodes to text holding a secret goes whole, which catches AUTH
 * PLAIN's "\0user\0password" and a Basic "user:password".
 *
 * secrets is every secret the server holds or was just given for this
 * request: the saved ones a test filled in and what the owner typed. Empty
 * ones are skipped; everything else is taken out wherever it appears,
 * since a word too many hidden costs a reader less than one shown.
 *
 * It reads nothing and keeps nothing: a test route calls it on the
 * remote's words before they go into its answer's detail or a line of the
 * log. Server only, as every module here is, since only the server ever
 * holds the secrets it is given.
 */
export function redactSecrets(text: string, secrets: readonly (string | null | undefined)[], mark = '[hidden]'): string {
  const given = [...new Set(secrets.filter((secret): secret is string => typeof secret === 'string' && secret !== ''))]
  if (given.length === 0 || text === '') return text
  // Every form a secret can take, longest first, so a secret inside a longer one never leaves the rest of it behind.
  const forms = new Set<string>()
  for (const secret of given) {
    const bytes = Buffer.from(secret, 'utf8')
    const base64 = bytes.toString('base64')
    const base64url = bytes.toString('base64url')
    for (const form of [secret, encodeURIComponent(secret), base64, base64.replace(/=+$/, ''), base64url]) if (form !== '') forms.add(form)
  }
  let out = text
  for (const form of [...forms].toSorted((a, b) => b.length - a.length)) out = out.split(form).join(mark)
  // Then any base64 word that decodes to something holding a secret: AUTH PLAIN, Basic credentials, a token wrapped with its user.
  return out.replace(/[A-Za-z0-9+/_-]{8,}={0,2}/g, (word) => (holdsSecret(word, given) ? mark : word))
}

function holdsSecret(word: string, secrets: readonly string[]): boolean {
  const standard = word.replace(/-/g, '+').replace(/_/g, '/')
  for (const decoded of [Buffer.from(standard, 'base64').toString('utf8'), Buffer.from(standard, 'base64').toString('latin1')]) {
    if (secrets.some((secret) => decoded.includes(secret))) return true
  }
  return false
}
