import Link from 'next/link'
import { siteConfig } from '@/config/site'
import { localePath } from '@/i18n/config'
import { getLocale } from '@/i18n/locale'
import { words } from '@/i18n/words'
import { cn } from '@/lib/utils'

/** "Need a website built too?" with a way to ask, wherever web hosting is offered. */
export function WebBuildNote({ className }: { className?: string }) {
  const t = words('pricing.web')
  return (
    <p className={cn('text-muted-foreground', className)}>
      {t('build')}{' '}
      <Link href={localePath(getLocale(), siteConfig.paths.contact)} className="text-link underline underline-offset-4 hover:text-foreground">
        {t('buildLink')}
      </Link>
    </p>
  )
}
