/**
 * The page's <main> landmark and the target of the skip link. tabIndex -1
 * lets the skip link move focus here (not just scroll), so the next Tab
 * lands on the first link in the page content in every browser and screen
 * readers announce the jump.
 *
 * It joins the class names plainly rather than merging them: the error pages
 * use it inside an error boundary, which runs in the browser on every page,
 * and class merging would ship with it.
 */
export function Main({ className, children }: { className?: string; children: React.ReactNode }) {
  return (
    <main id="main-content" tabIndex={-1} className={className ? `outline-none ${className}` : 'outline-none'}>
      {children}
    </main>
  )
}

/** The "Skip to main content" link. Put it first in <body>; it shows on keyboard focus. */
export function SkipLink({ children }: { children: React.ReactNode }) {
  return (
    <a href="#main-content" className="skip-link">
      {children}
    </a>
  )
}
