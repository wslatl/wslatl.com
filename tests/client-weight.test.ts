import { readdirSync, readFileSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

/**
 * The public pages' client script is mostly the framework's. What is ours is
 * kept small by keeping class merging, the variants library, Radix and the
 * button out of every Client Component the public pages load: a Server
 * Component can use them for free, a Client Component ships them to every
 * page that has it. The error boundary in the layout is one of those, so it
 * counts too. The admin has its own client code and is left out.
 */
const heavy = ['@/platform/components/button', '@/platform/lib/cn', '@radix-ui/', 'class-variance-authority', 'tailwind-merge', 'clsx']

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name)
    if (statSync(path).isDirectory()) return name === 'admin' ? [] : files(path)
    return /\.(ts|tsx)$/.test(name) ? [path] : []
  })
}

const clientFiles = [...files('components'), ...files('app/[locale]')].filter((file) => /^(['"])use client\1/m.test(readFileSync(file, 'utf8')))

describe('Client Components on the public pages', () => {
  it('are found, so this test cannot pass by looking at nothing', () => {
    expect(clientFiles.length).toBeGreaterThan(3)
  })

  it.each(clientFiles)('%s imports nothing heavy', (file) => {
    const imports = [...readFileSync(file, 'utf8').matchAll(/^import .*? from '([^']+)'/gm)].map((match) => match[1])
    for (const source of imports) {
      expect(heavy.some((name) => source === name || (name.endsWith('/') && source.startsWith(name))), `${file} imports ${source}`).toBe(false)
    }
    // `cn` merges classes with tailwind-merge, and lives in lib/utils beside plain helpers.
    expect(readFileSync(file, 'utf8')).not.toMatch(/import \{[^}]*\bcn\b[^}]*\} from '@\/lib\/utils'/)
  })
})
