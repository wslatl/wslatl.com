# The public pages' Content-Security-Policy

Next writes each page's data into it as inline scripts, so a public policy usually allows every inline script (`'unsafe-inline'`), which gives up most of what a policy is for. This folder names each page's own scripts instead, and the pages the build made stay static:

- **A page the build made** is the same for everyone, so its scripts are named by their SHA-256. `hash-inline.mjs` lists them after the build, in `.next/inline-scripts.json`. The scripts of the error page, which Next answers with when a page fails, are named beside them.
- **A page drawn for each request** gets a nonce that is new every time. Next takes it from the request and puts it on every script it writes.

The admin is not part of this: it has its own, stricter policy (`platform/admin/README.md`).

## Turning it on

1. **`package.json`**: run the list after every build, after anything else the app does there. The updater runs `npm run build`, so it gets it too.

   ```json
   "postbuild": "node platform/csp/hash-inline.mjs"
   ```

2. **The policy**, as a function of the script sources, in a module both files below can import:

   ```js
   /** @param {string} scripts */
   export const publicPolicy = (scripts) => ["default-src 'self'", `script-src ${scripts}`, "object-src 'none'" /* ... */].join('; ')
   ```

3. **`proxy.ts`**: `createProxy({ url: platform.url, isFile, pagePolicy: publicPolicy })`. Each page then gets its own policy, which replaces the one from `next.config.mjs`. For an app that leaves `upgrade-insecure-requests` out of the browser check, that is `(scripts) => withoutUpgrade(publicPolicy(scripts))`, in both files. The policy applies in `next dev` too, where `upgrade-insecure-requests` has Safari ask for HTTPS on localhost: leave it out there.

4. **`next.config.mjs`** keeps sending the policy for everything else (the files Next writes, Next's own assets), with no inline script at all: `publicPolicy("'self'")`. Any address under `/api` or `/.well-known`, and any path `isFile` names, gets the nonce, since one that is gone lands on the app's 404 page. A 404 under `/_next/` that a `matcher` keeps from the proxy does not, so draw that page to be read without scripts.

An app with languages of its own, and so no `createProxy`, does the same two steps itself:

```ts
const pages = createPagePolicy(publicPolicy)

// For every page, after secureRequest, and for any other address that can land on the 404 page:
const started = pages.start()
const headers = handOn(request)?.request.headers ?? new Headers(request.headers)
headers.set('content-security-policy', started)
return pages.finish(request, NextResponse.rewrite(url, { request: { headers } }), url.pathname, started)
```

`finish` takes the page's address inside the app, where the rewrite lands (`/en/pricing`), not the visitor's.

## Styles

The kit's components send no style attribute and no `<style>`, so an app's policy can hold styles to its own files as well: `style-src 'self'`, with `'unsafe-inline'` added only for `next dev`. The browser then drops any the app's own pages send, and says so in its console alone, so first turn each into a class or an SVG attribute (`fill`, `width`, `stop-color`) and show pictures with the kit's `Picture`. A style a script sets in the browser, React's included, is not held to this. `GlobalErrorPage` relies on that: it only ever draws in the browser, so it keeps its inline styles. Next's own error page, sent when not even that one can be drawn, loses its styling and still reads.

## What it needs from the app

- **No page made again while the site runs.** A page with `revalidate` gets new scripts the list has never seen, so `hash-inline.mjs` stops the build for one. A page made on demand (an address `generateStaticParams` left out) is not in the list either and cannot carry a nonce: turn such addresses away in the proxy, set `dynamicParams = false`, or draw the page for each request.
- **No inline event handlers** (`onclick="..."` in the HTML). React writes none.
- **The list.** In production a build without it answers every page with an error that says what to run, rather than pages whose scripts are refused. The updater's trial start then fails and the release never goes live, as long as the address it asks for (`updater.checkPath`, `/` unless set) gets its policy from here: a public page or, with `createProxy`, a route under `/api`. In an app with its own proxy, a route it asks for calls `createPagePolicy(publicPolicy).start()` itself.

A page's policy is a few kilobytes, about 50 bytes for each inline script. A request a page makes itself, as Next does ahead of each link in view, gets the short policy with the nonce, since no document opens from it, and is marked `private` so no shared cache hands it to a visitor. Node's own `fetch` counts as one, so a test that compares a page with its policy asks with `node:http`. A reverse proxy with small header buffers (nginx's `proxy_buffer_size` is 4 or 8 KB by default) needs room for it; Cloudflare's limit is far above.
