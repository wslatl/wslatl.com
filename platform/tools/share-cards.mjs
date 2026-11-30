#!/usr/bin/env node
/**
 * Writes the five slogan share cards, 1200x630 flattened on #000000, to a folder:
 *
 *   node platform/tools/share-cards.mjs <outDir>
 *
 * Run it from an app with the kit synced and `next` and `sharp` installed.
 * The kit keeps them in kit/brand/share/ (names in brand.json): run it again with
 * that folder as <outDir> whenever the card look changes, and commit the PNGs.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { basename, join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import sharp from 'sharp'
import { brandFile } from '../brand/index.mjs'
import { drawSloganCard } from '../og/slogan-card.mjs'

// Each name is a key of brand.json. Each address is the one the kit's docs give the app (README.md, kit/email/README.md).
export const CARDS = [
  { name: 'share-card', address: 'wslatl.com' },
  { name: 'share-card-billing', appName: 'Billing', address: 'billing.wslatl.com' },
  { name: 'share-card-kb', appName: 'Knowledge Base', address: 'knowledge.wslatl.com' },
  { name: 'share-card-status', appName: 'Status', address: 'status.wslatl.com' },
  { name: 'share-card-notifications', appName: 'Notifications', address: 'notification.wslatl.com' },
]

/** @param {string} outDir */
export async function writeShareCards(outDir) {
  const assetsDir = join(import.meta.dirname, '..', 'assets')
  mkdirSync(outDir, { recursive: true })
  for (const { name, ...card } of CARDS) {
    const file = basename(brandFile(name))
    const drawn = Buffer.from(await drawSloganCard({ ...card, assetsDir }).arrayBuffer())
    const png = await sharp(drawn).flatten({ background: '#000000' }).png({ palette: true, quality: 95, effort: 10, dither: 1 }).toBuffer()
    writeFileSync(join(outDir, file), png)
    console.log(`${file}: 1200x630, ${png.length} bytes`)
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const outDir = process.argv[2]
  if (!outDir) {
    console.error('Usage: node platform/tools/share-cards.mjs <outDir>')
    process.exit(1)
  }
  await writeShareCards(resolve(outDir))
}
