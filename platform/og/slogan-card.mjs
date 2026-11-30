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
import { brandFile } from '../brand/index.mjs'
import {
  CARD_ACCENT,
  CARD_BACKGROUND,
  CARD_BAR,
  CARD_BAR_HEIGHT,
  CARD_DESCRIPTION,
  CARD_HEIGHT,
  CARD_LIGHTS,
  APP_CARD_LOCKUP_HEIGHT,
  APP_CARD_LOCKUP_WIDTH,
  CARD_LOCKUP_HEIGHT,
  CARD_LOCKUP_WIDTH,
  SLOGAN_SIZES,
  CARD_TITLE,
  CARD_WIDTH,
} from './look.mjs'

export const SLOGAN_CARD_WIDTH = CARD_WIDTH
export const SLOGAN_CARD_HEIGHT = CARD_HEIGHT

/**
 * @typedef {object} SloganCardOptions
 * @property {string} [appName] An app's name (Billing, Knowledge Base, ...), set beside the lockup after a thin divider. Leave out for wslatl.com.
 * @property {string} address The address shown bottom right, such as "wslatl.com".
 * @property {string} assetsDir The folder holding `fonts/`: `platform/assets` in an app, `kit/assets` in the kit.
 * @property {string} [brandDir] The brand folder, holding the lockup. Defaults to `brand/` beside `assetsDir` (`platform/brand`, `kit/brand`), so an app whose script passes `platform/assets` needs no change.
 */

/**
 * @param {SloganCardOptions} options
 * @returns {ImageResponse}
 */
export function drawSloganCard({ appName, address, assetsDir, brandDir = join(assetsDir, '..', 'brand') }) {
  const asset = (/** @type {string[]} */ ...parts) => readFileSync(join(assetsDir, ...parts))
  // The main brand card is drawn at the owner's large scale; an app card keeps the smaller lockup.
  const size = appName ? SLOGAN_SIZES.app : SLOGAN_SIZES.main
  const lockup = `data:image/png;base64,${readFileSync(join(brandDir, brandFile('lockup'))).toString('base64')}`

  const card = h(
    'div',
    {
      style: {
        width: SLOGAN_CARD_WIDTH,
        height: SLOGAN_CARD_HEIGHT,
        display: 'flex',
        flexDirection: 'column',
        position: 'relative',
        padding: '56px 80px 70px 80px',
        backgroundColor: CARD_BACKGROUND,
        backgroundImage: CARD_LIGHTS,
        fontFamily: 'Geist',
        color: CARD_TITLE,
      },
    },
    h(
      'div',
      { style: { display: 'flex', alignItems: 'center' } },
      h('img', { src: lockup, width: appName ? APP_CARD_LOCKUP_WIDTH : CARD_LOCKUP_WIDTH, height: appName ? APP_CARD_LOCKUP_HEIGHT : CARD_LOCKUP_HEIGHT }),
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
      { style: { display: 'flex', flexDirection: 'column', marginTop: size.gap, fontSize: size.headline, fontWeight: 700, lineHeight: 1, letterSpacing: size.spacing } },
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
              fontSize: size.accent,
              letterSpacing: 0,
              // As .gradient-text does on the site: the gradient paints only
              // inside the word's box, and the italic letters lean past it (the
              // tail of the y hung below it and was cut off). The padding widens
              // the painted area, and the negative margins keep the layout where
              // it was, 24px from the next word.
              padding: '0 22px 36px 22px',
              margin: '0 2px -36px -22px',
              backgroundImage: CARD_ACCENT,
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
      { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'flex-end', fontSize: 26, lineHeight: 1.45 } },
      h(
        'div',
        { style: { display: 'flex', flexDirection: 'column', color: CARD_DESCRIPTION } },
        h('span', null, 'VPS, game servers, dedicated servers, and web hosting.'),
        h('span', null, 'Run by a small team in Missouri.'),
      ),
      h('span', { style: { fontWeight: 700, fontSize: 28 } }, address),
    ),
    // The gradient as a rule along the bottom edge.
    h('div', {
      style: { position: 'absolute', left: 0, bottom: 0, width: SLOGAN_CARD_WIDTH, height: CARD_BAR_HEIGHT, backgroundImage: CARD_BAR },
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
