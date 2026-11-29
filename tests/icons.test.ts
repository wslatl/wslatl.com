import { execSync } from 'node:child_process'
import { readFileSync } from 'node:fs'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import * as icons from '@/components/ui/icons'

/**
 * next.config.mjs sends every `lucide-react` import to components/ui/icons.tsx,
 * so a name imported anywhere that the file lacks fails the build. This says
 * which, in a test, before the build does.
 */
const files = execSync('git ls-files app components lib platform data i18n', { encoding: 'utf8' })
  .split('\n')
  .filter((file) => /\.(ts|tsx)$/.test(file))

const imported = new Set<string>()
for (const file of files) {
  for (const match of readFileSync(file, 'utf8').matchAll(/import\s+(type\s+)?\{([^}]*)\}\s+from\s+'lucide-react'/g)) {
    if (match[1]) continue
    for (const part of match[2].split(',')) {
      const name = part.trim()
      if (name && !name.startsWith('type ')) imported.add(name.split(/\s+as\s+/)[0].trim())
    }
  }
}

describe('the icons the site draws', () => {
  it('finds the imports, so this cannot pass by looking at nothing', () => {
    expect(imported.size).toBeGreaterThan(30)
  })

  it.each([...imported].toSorted())('has %s, and draws it as a 24 unit SVG that is hidden from screen readers', (name) => {
    const Icon = (icons as Record<string, unknown>)[name] as ((props: object) => React.ReactNode) | undefined
    expect(Icon, `${name} is not in components/ui/icons.tsx`).toBeTypeOf('function')
    const markup = renderToStaticMarkup(createElement(Icon as never, { className: 'size-4' }))
    expect(markup).toMatch(/^<svg [^>]*viewBox="0 0 24 24"[^>]*aria-hidden="true"/)
    expect(markup).toContain('class="lucide')
    expect(markup).toContain('size-4')
  })

  it('names an icon that has a label, so it is not hidden', () => {
    const markup = renderToStaticMarkup(createElement(icons.Check as never, { 'aria-label': 'Done' }))
    expect(markup).toContain('aria-label="Done"')
    expect(markup).not.toContain('aria-hidden')
  })
})
