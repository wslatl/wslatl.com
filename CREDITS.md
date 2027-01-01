# Credits

## Fonts

Three font files come with the shared kit, under `platform/assets/fonts/`, because the share card of every page is drawn on the server (`platform/og/`, through `app/og/route.tsx`) and needs the font data on disk. They are under the SIL Open Font Licence 1.1, which permits bundling and redistribution.

| File | Family | Source |
| --- | --- | --- |
| `Geist-400.ttf`, `Geist-700.ttf` | Geist | [vercel/geist-font](https://github.com/vercel/geist-font) via Google Fonts |
| `InstrumentSerif-Italic.ttf` | Instrument Serif | [Instrument/instrument-serif](https://github.com/Instrument/instrument-serif) |

Copyright 2024 The Geist Project Authors. Copyright 2022 The Instrument Serif Project Authors. Each file also carries its own copyright notice and the licence address in its name table.

These are families the site itself loads through `next/font` (`platform/fonts.ts`, with Geist Mono for codes), so a share card and the page it links to are set in the same type. The files are static instances cut down to the Latin letters the five languages use: the card renderer fails on the variable Geist, and `tests/share-card.test.ts` fails if a card ever needs a character they do not have.

## Icons

The TikTok, YouTube, Instagram and X icons in `components/ui/social-links.tsx`, and the same ones as pictures in `public/email/`, are from [Simple Icons](https://simpleicons.org), which is in the public domain (CC0 1.0). The marks belong to their owners, and are used only to link our profiles.

`components/ui/icons.tsx` holds the path data of the [Lucide](https://lucide.dev) icons the site uses, copied as it is from the `lucide-react` package (it stays a dependency, for its types and the tests). Lucide's licence, which applies to those files, is below. Some of the icons are derived from Feather, under the MIT licence further down.

```text
ISC License

Copyright (c) 2026 Lucide Icons and Contributors

Permission to use, copy, modify, and/or distribute this software for any
purpose with or without fee is hereby granted, provided that the above
copyright notice and this permission notice appear in all copies.

THE SOFTWARE IS PROVIDED "AS IS" AND THE AUTHOR DISCLAIMS ALL WARRANTIES
WITH REGARD TO THIS SOFTWARE INCLUDING ALL IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS. IN NO EVENT SHALL THE AUTHOR BE LIABLE FOR
ANY SPECIAL, DIRECT, INDIRECT, OR CONSEQUENTIAL DAMAGES OR ANY DAMAGES
WHATSOEVER RESULTING FROM LOSS OF USE, DATA OR PROFITS, WHETHER IN AN
ACTION OF CONTRACT, NEGLIGENCE OR OTHER TORTIOUS ACTION, ARISING OUT OF
OR IN CONNECTION WITH THE USE OR PERFORMANCE OF THIS SOFTWARE.
```

```text
The MIT License (MIT) (for the icons derived from Feather)

Copyright (c) 2013-present Cole Bemis

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.
```

## The WSLATL lockup

`platform/brand/lockup/wslatl-lockup.png` is the full WSLATL lockup (the mark, "WSLATL" and "Private Hosting") from the brand kit, as it ships: trimmed of its transparent margin and resized, nothing else. It is WSLATL LLC's own artwork. The header's mark is the kit's too, `platform/brand/lockup/wslatl-mark-32.png` and its 64px copy for sharper screens. See Images in `README.md`.
