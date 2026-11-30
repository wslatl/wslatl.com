import { ImageResponse } from 'next/og'
import { cardAssets } from './assets'
import { cardAddress, clampText, oneLine, tieEnd } from './text'
import {
  CARD_BACKGROUND,
  CARD_BAR,
  CARD_BAR_HEIGHT,
  CARD_DESCRIPTION,
  CARD_HEIGHT,
  CARD_KICKER,
  CARD_LIGHTS,
  CARD_LOCKUP_HEIGHT,
  CARD_LOCKUP_WIDTH,
  CARD_TITLE,
  CARD_WIDTH,
} from './look.mjs'

/**
 * The share card: the picture a link to one of WSLATL's pages shows when it
 * is shared on Discord, X, Slack and the rest. wslatl.com, the knowledge
 * base, status and notification all draw it from here, so they look alike.
 *
 * It is the owner's own design (look.mjs, shared with the slogan card): the
 * full lockup top left on black, a cyan light in the top-right corner and a
 * violet one in the bottom right, the title in the page's text colour, the
 * description in its muted grey, the kicker in the link blue, and the brand
 * gradient as a bar along the bottom edge.
 */
export { CARD_BACKGROUND, CARD_DESCRIPTION, CARD_HEIGHT, CARD_KICKER, CARD_TITLE, CARD_WIDTH }

export interface ShareCardInput {
  /** What the page is called. */
  title: string
  /** The small line above the title: the game, on a game's page. */
  kicker?: string
  /** One or two sentences under the title. */
  description?: string
  /** The site's address, shown bottom right, with or without https://. */
  address: string
  /** The app's name, for the logo's alt text. */
  appName: string
}

/**
 * Draws a card from plain words. Every text is cleaned and cut to fit, so
 * no input can run off the card, break the layout or make it slow to draw.
 */
export function drawShareCard(input: ShareCardInput): ImageResponse {
  const assets = cardAssets()

  // Every page's words are shorter than these today. They only stop a very
  // long partner name or a new translation from running off the card.
  const title = tieEnd(clampText(oneLine(input.title), 90))
  const kicker = clampText(oneLine(input.kicker), 40)
  const description = tieEnd(clampText(oneLine(input.description), 220))
  const address = cardAddress(input.address)
  const appName = clampText(oneLine(input.appName), 60) || 'WSLATL'

  // A short title can be set large; a long one has to come down to fit. The
  // cut-offs were measured on every title the site has, in all five
  // languages: at each size they take two lines at most, which leaves room
  // for the kicker above and a description of three or four lines below.
  const titleSize = title.length > 46 ? 58 : title.length > 36 ? 70 : 84

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          backgroundColor: CARD_BACKGROUND,
          backgroundImage: CARD_LIGHTS,
          padding: '56px 80px 70px',
          fontFamily: 'Geist',
        }}
      >
        {/* oxlint-disable-next-line nextjs/no-img-element -- ImageResponse draws plain elements, so next/image does not apply */}
        <img src={assets.lockup} width={CARD_LOCKUP_WIDTH} height={CARD_LOCKUP_HEIGHT} alt={`WSLATL ${appName}`} />

        <div style={{ display: 'flex', flexDirection: 'column' }}>
          {kicker ? (
            <div
              style={{
                fontFamily: 'Instrument Serif',
                fontStyle: 'italic',
                fontSize: 44,
                lineHeight: 1,
                color: CARD_KICKER,
                marginBottom: 14,
              }}
            >
              {kicker}
            </div>
          ) : null}
          <div
            style={{
              fontSize: titleSize,
              fontWeight: 700,
              lineHeight: 1.04,
              letterSpacing: -titleSize * 0.03,
              color: CARD_TITLE,
            }}
          >
            {title}
          </div>
        </div>

        <div style={{ display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between', gap: 40 }}>
          <div style={{ fontSize: 26, lineHeight: 1.4, color: CARD_DESCRIPTION, maxWidth: 820 }}>{description}</div>
          {/* The address cannot wrap, so it never shrinks: the description
              gives way. */}
          <div style={{ fontSize: 26, lineHeight: 1.4, fontWeight: 700, color: CARD_TITLE, flexShrink: 0 }}>{address}</div>
        </div>

        {/* The brand gradient, as an accent bar and nothing else. Satori needs
            an explicit width and backgroundImage: the left/right pair and the
            background shorthand that work in a browser drew nothing. */}
        <div
          style={{
            position: 'absolute',
            left: 0,
            bottom: 0,
            width: CARD_WIDTH,
            height: CARD_BAR_HEIGHT,
            backgroundImage: CARD_BAR,
          }}
        />
      </div>
    ),
    {
      width: CARD_WIDTH,
      height: CARD_HEIGHT,
      fonts: [
        { name: 'Geist', data: assets.geistRegular, weight: 400, style: 'normal' },
        { name: 'Geist', data: assets.geistBold, weight: 700, style: 'normal' },
        { name: 'Instrument Serif', data: assets.serifItalic, weight: 400, style: 'italic' },
      ],
    },
  )
}
