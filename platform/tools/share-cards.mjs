#!/usr/bin/env node
/**
 * Writes the five slogan share cards, 1200x630 flattened on #000000, to a folder:
 *
 *   node platform/tools/share-cards.mjs <outDir>
 *
 * Run it from an app with the kit synced and `next` and `sharp` installed.
 * The PNGs are attached to a kit release by hand.
 */
import { mkdirSync, writeFileSync } from 'node:fs'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import sharp from 'sharp'
import { drawSloganCard } from '../og/slogan-card.mjs'

// Each address is the one the kit's docs give the app (README.md, kit/email/README.md).
export const CARDS = [
  { file: 'share-card.png', address: 'wslatl.com' },
  { file: 'share-card-billing.png', appName: 'Billing', address: 'billing.wslatl.com' },
  { file: 'share-card-kb.png', appName: 'Knowledge Base', address: 'knowledge.wslatl.com' },
  { file: 'share-card-status.png', appName: 'Status', address: 'status.wslatl.com' },
  { file: 'share-card-notifications.png', appName: 'Notifications', address: 'notification.wslatl.com' },
]

/** @param {string} outDir */
export async function writeShareCards(outDir) {
  const assetsDir = join(import.meta.dirname, '..', 'assets')
  mkdirSync(outDir, { recursive: true })
  for (const { file, ...card } of CARDS) {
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
