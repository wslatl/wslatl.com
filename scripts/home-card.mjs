/**
 * Draws public/og-image.png, the home page's share picture (every other page
 * has a card the kit draws, through app/og/route.tsx): the kit's slogan card
 * (platform/og/slogan-card.mjs) on black, with the fonts and lockup from the
 * kit's platform/assets/. Run it after a change to the slogan or the
 * branding: `npm run home:card`.
 */
import { writeFileSync } from 'node:fs'
import { join } from 'node:path'
import sharp from 'sharp'
import { drawSloganCard } from '../platform/og/slogan-card.mjs'

const root = join(import.meta.dirname, '..')

const drawn = Buffer.from(await drawSloganCard({ address: 'wslatl.com', assetsDir: join(root, 'platform', 'assets') }).arrayBuffer())
const png = await sharp(drawn).flatten({ background: '#000000' }).png({ palette: true, quality: 95, effort: 10, dither: 1 }).toBuffer()
writeFileSync(join(root, 'public', 'og-image.png'), png)
console.log(`public/og-image.png: 1200x630, ${png.length} bytes`)
