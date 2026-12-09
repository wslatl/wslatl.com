# platform/brand/

Every web-ready WSLATL brand file, once. An app that takes the kit gets them from `platform:sync` as `platform/brand/`; a repo without the kit takes the zip each kit release carries (below). Nobody uploads a logo or a profile picture again for a new repo.

`brand.json` lists every file by name, with its size, type and use. `tests/brand.test.ts` checks that every entry exists at that pixel size and that no file is missing from the list.

## The rule

Wherever WSLATL's logo is cropped or shown in a circle, use the profile logo in `profile/`: round avatar slots, profile pictures, webhook avatars and app icons. It is scaled to fit a crop; the wide lockup and the mark are not, and lose their edges in a circle.

There is one profile set, plain, in five sizes. Keep the file names. Never an `-ink` version: the owner chose the one without ink, and none is kept here.

| Use | Name in `brand.json` |
|---|---|
| A round slot in the app's own UI | the smallest size at or above the slot's width: `profileAvatar(size)` |
| A webhook's or any external avatar (Discord or Slack `avatar_url`) | `profile-512`, hosted at a stable public address |
| An app icon | `profile-512`, or `profile-1024` where a store asks for it |

## The folders

| Folder | What is in it | When to use it |
|---|---|---|
| `logo/` | `wslatl-logo-<n>x<n>.png`, 16 to 1024, and `wslatl-logo.svg` | The mark on its own: favicons, listings, anywhere that is not cropped. The SVG for print and very large uses. |
| `profile/` | `wslatl-profile-<n>x<n>.png`: 128, 192, 256, 512, 1024 | Anything cropped or round (see the rule). |
| `lockup/` | `wslatl-lockup.png` (448 by 128), `wslatl-mark-32.png`, `wslatl-mark-64.png` | The wide logo on share cards and the footer, and the header mark (the `Logo` component). |
| `banner/` | `wslatl-banner-<w>x<h>.png`, 234 by 60 up to 1920 by 600 | Social and web banners, at the exact size a slot asks for. |
| `email/` | `wslatl-wide-dark.png` (196 by 56), `wslatl-mark.png` (64 by 64) | The pictures every email loads. They are served from wslatl.com's `public/email/`, with `EMAIL_ASSET_VERSION` in `kit/email/brand.ts` as the `?v=`; bump it when a file here changes and wslatl.com's copy is replaced. |
| `icons/` | `favicon.ico`, `favicon.png`, `icon-192.png`, `icon-512.png`, `icon-maskable-512.png`, `apple-icon.png` (180) | The site's favicon, web app manifest and home screen icon. `favicon.ico` holds PNG frames at 16, 32 and 48 (the logo files of those sizes). `icon-maskable-512.png` is the plain profile drawn on solid `#000000`, opaque and full bleed, because a launcher fills a clear background with its own colour, often white; the mark sits well inside the safe circle. `apple-icon.png` is made from the plain profile. |
| `share/` | `share-card.png` and one each for billing, the knowledge base, status and notifications, 1200 by 630 | The slogan card for an app that cannot draw its own. Drawn by `kit/tools/share-cards.mjs` with `kit/og/slogan-card.mjs`, which stay the source: run the tool again with `kit/brand/share` as its folder when the card look changes, and commit the PNGs. |

Fonts are not here; they stay in `kit/assets/fonts/`. The guideline documents, the guideline illustrations and the 5.9 MB banner SVG are in the brand kit only.

## The helpers

`kit/brand/index.mjs` is plain Node, so a build script can import it as well as the app (`index.ts` re-exports it).

```ts
import { brandAsset, brandFile, profileAvatar, WEBHOOK_AVATAR_FILE } from '@/platform/brand'

brandAsset('profile-512')   // 'platform/brand/profile/wslatl-profile-512x512.png'
brandAsset('banner-1200x630')
brandFile('lockup')         // 'lockup/wslatl-lockup.png', inside the brand folder
profileAvatar(40)           // 'platform/brand/profile/wslatl-profile-128x128.png'
profileAvatar(300)          // 'platform/brand/profile/wslatl-profile-512x512.png'
```

- `brandAsset(name)` is the file's path in an app. `brandFile(name)` is the path inside the brand folder, for a script that joins it to the folder it reads from. Both throw on a name that is not in `brand.json`.
- `profileAvatar(size)` is the smallest profile file at or above `size`, so a file is never scaled up, and the 1024 file for anything larger. `@/platform/brand/profile` still exports it.
- `BRAND` is the manifest, `PROFILE_SIZES` and `WEBHOOK_AVATAR_FILE` as before.

Copy or serve a file from the path; host `profile-512` at a public address of the app's own for webhooks. An image that a bundler imports (the `Logo` component's marks) keeps a static import of the file, because a bundler cannot follow a computed path.

## In a repo without the kit

Billing keeps its own copy of these files in its repo, taken from the kit's release with the script below. Each kit release carries `wslatl-brand-<version>.zip` (this folder at that tag, as `brand/`) and its `.sha256`, made by `node kit/tools/brand-zip.mjs <version>`.

Copy this to `scripts/fetch-brand.sh`. Set `VERSION` and `SHA256` together, the hash from the release's `wslatl-brand-<version>.zip.sha256`, and run the script again whenever the pinned version changes. It needs `gh` signed in with access to `wslatl/platform`.

```bash
#!/usr/bin/env bash
# Takes the WSLATL brand folder from a kit release into public/brand/.
set -euo pipefail

VERSION="v0.4.6"
SHA256="<the hash from wslatl-brand-v0.4.6.zip.sha256>"
DEST="public/brand"

tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT

gh release download "$VERSION" --repo wslatl/platform --pattern 'wslatl-brand-*' --dir "$tmp"
echo "$SHA256  $tmp/wslatl-brand-$VERSION.zip" | sha256sum -c -
unzip -q "$tmp/wslatl-brand-$VERSION.zip" -d "$tmp/out"
rm -rf "$DEST"
mkdir -p "$(dirname "$DEST")"
mv "$tmp/out/brand" "$DEST"
echo "Brand $VERSION is in $DEST"
```
