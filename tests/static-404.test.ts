import { existsSync, readFileSync, statSync } from 'node:fs'
import { dirname, join, relative, resolve } from 'node:path'
import { describe, expect, it } from 'vitest'

// Next adds the client code that app/global-not-found.tsx reaches to the
// first load of EVERY route, the admin's included. A 'use client' module or
// next/link (about 30 kB) anywhere under it made every page of this site
// 32.8 kB heavier (platform/i18n/README.md, "The 404 page's server render").
// This walks the 404's imports, the kit's included, and says where one is.

const root = resolve(__dirname, '..')

/** Each pulls client code into every route: the router, or the kit's index, which re-exports client components. */
const forbidden: [RegExp, string][] = [
  [/^next\/link(\.js)?$/, 'next/link'],
  [/^@\/platform\/components(\/index(\.ts)?)?$/, "the kit's components index, which re-exports client components"],
]

const assets = /\.(css|json|png|jpe?g|svg|woff2?)$/

const extensions = ['', '.ts', '.tsx', '.mjs', '.js', '/index.ts', '/index.tsx']

function resolveFile(base: string): string | null {
  for (const ext of extensions) {
    const file = base + ext
    if (existsSync(file) && statSync(file).isFile()) return file
  }
  return null
}

/** The local file an import names, or null for a package (checked against `forbidden`), a stylesheet, JSON or a picture. */
function localTarget(spec: string, from: string): string | null {
  if (assets.test(spec)) return null
  if (spec.startsWith('@/')) return resolveFile(join(root, spec.slice(2)))
  if (spec.startsWith('.')) return resolveFile(resolve(dirname(from), spec))
  return null
}

const importPattern = /(?:^|\n)\s*(?:import|export)\s+(?!type\b)(?:[^'"]*?\sfrom\s+)?['"]([^'"]+)['"]|\bimport\s*\(\s*['"]([^'"]+)['"]/g

function problemsFrom(entry: string): string[] {
  const seen = new Set<string>()
  const problems: string[] = []
  const visit = (file: string, via: string) => {
    if (seen.has(file)) return
    seen.add(file)
    const source = readFileSync(file, 'utf8')
    const name = relative(root, file).replaceAll('\\', '/')
    // The directive comes before any code; comments may come before it.
    const code = source.replace(/\/\*[\s\S]*?\*\//g, '').replace(/\/\/[^\n]*/g, '').trimStart()
    if (/^['"]use client['"]/.test(code)) problems.push(`${name} is a client module (reached from ${via})`)
    if (/import\s*\{[^}]*\bNextIntlClientProvider\b/.test(source)) problems.push(`${name} imports NextIntlClientProvider`)
    for (const [, staticSpec, dynamicSpec] of source.matchAll(importPattern)) {
      const spec = staticSpec ?? dynamicSpec
      for (const [pattern, what] of forbidden) if (pattern.test(spec)) problems.push(`${name} imports ${what}`)
      const target = localTarget(spec, file)
      if (target) visit(target, name)
      // A local import the walk cannot follow would hide whatever it reaches.
      else if ((spec.startsWith('.') || spec.startsWith('@/')) && !assets.test(spec)) problems.push(`${name} imports ${spec}, which this test cannot find`)
    }
  }
  visit(entry, 'the 404')
  return problems
}

describe('app/global-not-found.tsx', () => {
  it('reaches no client code, so it adds nothing to any route', () => {
    expect(problemsFrom(join(root, 'app/global-not-found.tsx'))).toEqual([])
  })

  it('is checked by a walk that finds what it is for', () => {
    // The normal footer has the scrambled email, a client island, and the
    // layout reaches the theme index, which re-exports the theme toggle.
    expect(problemsFrom(join(root, 'components/layout/footer.tsx')).join('\n')).toMatch(/client module/)
    expect(problemsFrom(join(root, 'app/[locale]/layout.tsx')).join('\n')).toMatch(/client module/)
  })
})
