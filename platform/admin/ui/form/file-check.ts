/**
 * A first look at a chosen file, in the browser, so a phone does not wait on
 * an upload that will be refused. The server checks again: this is a
 * convenience, never the guarantee.
 */
export type FileProblem = 'type' | 'size' | 'empty'

/** ".md,.mdx" or [".md", ".mdx"] as lower-case extensions, each with its dot. */
export function acceptList(accept: string | readonly string[]): string[] {
  const list = typeof accept === 'string' ? accept.split(',') : accept
  return list.map((item) => item.trim().toLowerCase()).filter(Boolean).map((item) => (item.startsWith('.') ? item : `.${item}`))
}

/** What is wrong with a file by its name and size alone, or null. Types are told by extension, as the server's own check is. */
export function fileProblem(file: { name: string; size: number }, accept: string | readonly string[], maxBytes: number): FileProblem | null {
  const name = file.name.toLowerCase()
  if (!acceptList(accept).some((extension) => name.endsWith(extension))) return 'type'
  if (file.size === 0) return 'empty'
  if (file.size > maxBytes) return 'size'
  return null
}
