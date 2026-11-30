/**
 * The slogan share card, as plain Node so a build script can import it
 * without TSX: wslatl.com draws public/og-image.png with it, and
 * `kit/tools/share-cards.mjs` draws the other apps' home cards. Same black,
 * lockup, fonts and gradient bar as the per-page card.
 */
import { readFileSync } from 'node:fs'
import { join } from 'node:path'
// With .js: next has no exports map, so a plain script names the file.
import { ImageResponse } from 'next/og.js'
import { createElement as h } from 'react'

export const SLOGAN_CARD_WIDTH = 1200
export const SLOGAN_CARD_HEIGHT = 630

const BACKGROUND = '#000000'
const TEXT = '#EDEDED'
const MUTED = '#A1A1A1'
// The site's gradient-text in sRGB, dark theme: the renderer reads no oklch().
const ACCENT_FROM = '#1fc6ff'
const ACCENT_TO = '#496fff'

/**
 * @typedef {object} SloganCardOptions
 * @property {string} [appName] An app's name (Billing, Knowledge Base, ...), set beside the lockup after a thin divider. Leave out for wslatl.com.
 * @property {string} address The address shown bottom right, such as "wslatl.com".
 * @property {string} assetsDir The folder holding `brand/` and `fonts/`: `platform/assets` in an app, `kit/assets` in the kit.
 */

/**
 * @param {SloganCardOptions} options
 * @returns {ImageResponse}
 */
export function drawSloganCard({ appName, address, assetsDir }) {
  const asset = (/** @type {string[]} */ ...parts) => readFileSync(join(assetsDir, ...parts))
  const lockup = `data:image/png;base64,${asset('brand', 'wslatl-lockup.png').toString('base64')}`

  const card = h(
    'div',
    {
      style: {
        width: SLOGAN_CARD_WIDTH,
        height: SLOGAN_CARD_HEIGHT,
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        padding: '60px 88px 76px 88px',
        backgroundColor: BACKGROUND,
        fontFamily: 'Geist',
        color: TEXT,
      },
    },
    h(
      'div',
      { style: { display: 'flex', alignItems: 'center' } },
      h('img', { src: lockup, width: 224, height: 64 }),
      appName
        ? h(
            'div',
            { style: { display: 'flex', alignItems: 'center', marginLeft: 28 } },
            h('div', { style: { width: 2, height: 36, backgroundColor: '#333333' } }),
            h('span', { style: { marginLeft: 28, fontSize: 34, fontWeight: 700, letterSpacing: -0.5 } }, appName),
          )
        : null,
    ),
    h(
      'div',
      { style: { display: 'flex', flexDirection: 'column', marginTop: 64, fontSize: 96, fontWeight: 700, lineHeight: 1, letterSpacing: -2.6 } },
      h('div', { style: { display: 'flex' } }, 'Hosting that'),
      h(
        'div',
        { style: { display: 'flex', alignItems: 'baseline', marginTop: 4 } },
        h(
          'span',
          {
            style: {
              fontFamily: 'Instrument Serif',
              fontStyle: 'italic',
              fontWeight: 400,
              fontSize: 108,
              letterSpacing: 0,
              // As .gradient-text does on the site: the gradient paints only
              // inside the word's box, and the italic letters lean past it (the
              // tail of the y hung below it and was cut off). The padding widens
              // the painted area, and the negative margins keep the layout where
              // it was, 24px from the next word.
              padding: '0 22px 36px 22px',
              margin: '0 2px -36px -22px',
              backgroundImage: `linear-gradient(135deg, ${ACCENT_FROM}, ${ACCENT_TO})`,
              backgroundClip: 'text',
              color: 'transparent',
            },
          },
          'actually',
        ),
        h('span', null, 'gives a damn.'),
      ),
    ),
    h('div', { style: { display: 'flex', flexGrow: 1 } }),
    h(
      'div',
      { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', fontSize: 24, lineHeight: 1.45 } },
      h(
        'div',
        { style: { display: 'flex', flexDirection: 'column' } },
        h('span', { style: { color: MUTED } }, 'VPS, game servers, dedicated servers, and web hosting.'),
        h('span', null, 'Run by a small team in Missouri.'),
      ),
      h('span', { style: { fontWeight: 700 } }, address),
    ),
    // The gradient as a rule along the bottom edge.
    h('div', {
      style: { position: 'absolute', left: 0, bottom: 0, width: SLOGAN_CARD_WIDTH, height: 8, backgroundImage: 'linear-gradient(90deg, #7879F2, #23C7E5)' },
    }),
  )

  return new ImageResponse(card, {
    width: SLOGAN_CARD_WIDTH,
    height: SLOGAN_CARD_HEIGHT,
    fonts: [
      { name: 'Geist', data: asset('fonts', 'Geist-400.ttf'), weight: 400, style: 'normal' },
      { name: 'Geist', data: asset('fonts', 'Geist-700.ttf'), weight: 700, style: 'normal' },
      { name: 'Instrument Serif', data: asset('fonts', 'InstrumentSerif-Italic.ttf'), weight: 400, style: 'italic' },
    ],
  })
}
