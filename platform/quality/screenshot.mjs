// The browser checks attach a full-page picture of each page to the report.
// WebKit refuses a picture taller than 32767 device pixels, and a long page on
// a phone (a legal text, a reference guide) is taller than that at 2x or 3x.
// Such a page gets its first screen only, with a note in the report, so the
// check fails on the page and never on the tool.

/** WebKit's largest picture, in device pixels. */
export const WEBKIT_MAX_PIXELS = 32_767

/**
 * Whether a full-page picture of a page this tall fits under WebKit's limit.
 * @param {number} height the page's height in CSS pixels (scrollHeight)
 * @param {number} [scale] the device pixel ratio
 */
export const fullPageFits = (height, scale = 1) => Math.ceil(height * scale) <= WEBKIT_MAX_PIXELS
