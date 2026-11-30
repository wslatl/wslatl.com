// @ts-check

/**
 * The few lines that put the visitor's saved theme on <html> before the
 * page paints, so a light choice never flashes dark first. They run in the
 * head, ahead of the stylesheet's first use, and do one thing: when the
 * visitor chose a theme with the toggle, set data-theme to it. With no
 * choice they leave data-theme unset, and styles/tokens.css follows the
 * system setting by itself (a media block), live as the system changes.
 * Without script, or when storage is refused, the page is the system's
 * theme: nothing breaks.
 *
 * It is a constant string with no value from the request in it, written
 * into the page by ThemeScript (script.tsx). Under a Content Security
 * Policy it runs through the page's nonce (the admin's) or the policy's
 * own allowance for inline script (the public pages'); hash.mjs gives its
 * SHA-256 for a policy that names scripts by hash instead.
 */
export const THEME_KEY = 'theme'

export const themeInitScript = `(function(){try{var s=localStorage.getItem('${THEME_KEY}');if(s==='light'||s==='dark')document.documentElement.dataset.theme=s}catch(e){}})()`
