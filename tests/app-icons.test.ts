import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'

// Cropped or round icons are the kit's plain profile logo, never an ink version.
describe('the cropped app icons', () => {
  it.each(['apple-icon.png', 'icon-maskable-512.png'])('%s is the kit file, byte for byte', (name) => {
    expect(readFileSync(`public/${name}`).equals(readFileSync(`platform/brand/icons/${name}`))).toBe(true)
  })
})
