import { Button } from '@/platform/components/button'

interface MobileMenuEndProps {
  registerHref: string
  /** The header's own words, already in this page's language. */
  labels: {
    getStarted: string
    newTab: string
    reviewNote: string
  }
}

/**
 * What the mobile menu has under its list of links (the kit's header puts
 * it there): the way to sign up. The languages come after it, from the
 * kit's own picker (SiteHeader's `languages`). Get started opens a new tab,
 * so the page stays where it was; the kit's header closes the menu on a tap
 * on any link in it, so the menu is not still covering the page when the
 * visitor comes back.
 */
export function MobileMenuEnd({ registerHref, labels }: MobileMenuEndProps) {
  return (
    <>
      <Button asChild size="lg" className="mt-6 w-full">
        <a href={registerHref} target="_blank" rel="noopener noreferrer">
          {labels.getStarted}
          <span className="sr-only">{labels.newTab}</span>
        </a>
      </Button>
      <p className="mt-3 text-center text-sm text-muted-foreground">{labels.reviewNote}</p>
    </>
  )
}
