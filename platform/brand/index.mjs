/**
 * Where WSLATL's brand files are and what they are for. Plain Node, so a
 * build script can import it as well as the app: `brand.json` is the one
 * list, and every file in this folder is in it.
 *
 * The files live in `kit/brand/` and reach an app as `platform/brand/`.
 */
import manifest from './brand.json' with { type: 'json' }

/**
 * @typedef {object} BrandEntry
 * @property {string} file The path inside the brand folder, such as `profile/wslatl-profile-512x512.png`.
 * @property {number} width In pixels; an icon file with several sizes gives its largest.
 * @property {number} height
 * @property {'png' | 'svg' | 'ico'} type
 * @property {string} use What it is for.
 */

/** Where the folder is in an app, which the kit's sync fills. */
export const BRAND_DIR = 'platform/brand'

/** Every entry, by name. */
export const BRAND = /** @type {Readonly<Record<string, BrandEntry>>} */ (manifest)

/**
 * @param {string} name
 * @returns {BrandEntry}
 */
function entryFor(name) {
  if (!Object.hasOwn(BRAND, name)) throw new Error(`No brand file named "${name}". The names are in kit/brand/brand.json.`)
  return BRAND[name]
}

/**
 * A file's path inside the brand folder, such as `lockup/wslatl-lockup.png`.
 * For a script that joins it to the folder it reads from (`kit/brand` in the kit).
 * @param {string} name a key of `brand.json`
 * @returns {string}
 * @throws on a name that is not in `brand.json`
 */
export const brandFile = (name) => entryFor(name).file

/**
 * A file's path in an app, such as `platform/brand/lockup/wslatl-lockup.png`.
 * @param {string} name a key of `brand.json`
 * @returns {string}
 * @throws on a name that is not in `brand.json`
 */
export const brandAsset = (name) => `${BRAND_DIR}/${brandFile(name)}`

/** The sizes the profile files come in, in pixels, smallest first. */
export const PROFILE_SIZES = /** @type {const} */ ([128, 192, 256, 512, 1024])

/** Where the profile files are in an app. */
export const PROFILE_DIR = `${BRAND_DIR}/profile`

/** The file for a webhook's or any external avatar (Discord, Slack `avatar_url`): host it at a stable public address. */
export const WEBHOOK_AVATAR_FILE = 'wslatl-profile-512x512.png'

/**
 * The profile logo, drawn to fit a crop, for a slot `size` pixels wide: the
 * smallest file at or above it, so it is never scaled up, and the largest
 * when the slot is bigger than that. Plain only. Returns the path in an app,
 * such as `platform/brand/profile/wslatl-profile-256x256.png`.
 * @param {number} size
 * @returns {string}
 */
export function profileAvatar(size) {
  const px = PROFILE_SIZES.find((candidate) => candidate >= size) ?? PROFILE_SIZES[PROFILE_SIZES.length - 1]
  return brandAsset(`profile-${px}`)
}
