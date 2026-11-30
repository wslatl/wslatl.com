import { NavLabel } from '../components/shell-nav'
import { contentText } from '../server/page-language'
import { Button } from './button'
import { Page } from './page'
import { PageHeader } from './page-header'
import { Section } from './section'
import { type } from './type'

/** How an app's server is restarted, which decides how the fix is worded: in a hosting panel, or with Docker Compose. */
export type RestartHow = 'panel' | 'compose'

export type NeedsSettingsProps = {
  /** The page's own title ("Guides"). Left out, the label of its sidebar row. */
  title?: string
  /** What the page uses the settings for, the feature's own sentence: "Guides are read and saved through GitHub." */
  about: string
  /** What is wrong, one sentence for each setting, by its name and never its value: "GITHUB_TOKEN is not set." */
  problems: readonly string[]
  /** The app's Help topic for these settings, such as "/admin/help/settings#github". */
  help?: string
  restartHow?: RestartHow
  /** The check itself failed, so nobody can say which settings are wrong. */
  failed?: boolean
}

/** A setting's name, as the problems name it: capitals, digits and at least one underscore, such as GITHUB_TOKEN. */
const settingName = /\b[A-Z][A-Z0-9]*(?:_[A-Z0-9]+)+\b/g

/**
 * A sentence with every setting's name in it set in a code chip, so the
 * name reads as a name: "GITHUB_TOKEN is not set." The rest stays text, and
 * all of it is React text, so nothing in a sentence can become markup.
 */
export function withNameChips(sentence: string): React.ReactNode[] {
  const parts: React.ReactNode[] = []
  let last = 0
  for (const match of sentence.matchAll(settingName)) {
    const at = match.index ?? 0
    if (at > last) parts.push(sentence.slice(last, at))
    parts.push(
      <code key={at} translate="no" className={type.code}>
        {match[0]}
      </code>,
    )
    last = at + match[0].length
  }
  if (last < sentence.length) parts.push(sentence.slice(last))
  return parts
}

const chip = (chunks: React.ReactNode) => (
  <code translate="no" className={type.code}>
    {chunks}
  </code>
)

/**
 * A page that cannot work until the app's settings are right, inside the
 * shell (the admin UI spec, 3.6): the page's own title, then a warning
 * section saying which settings are missing or wrong, by name in a code
 * chip, and the fix in the words for how this app restarts, with the app's
 * Help topic for them. Never a value, nor any part of one. The sidebar, the
 * pages that do not need the settings, Help and Updates keep working.
 *
 * Its own words follow the page's language; the sentences are the app's,
 * from its feature's check, in the same language.
 */
export function NeedsSettings({ title, about, problems, help, restartHow = 'panel', failed = false }: NeedsSettingsProps) {
  const { t } = contentText()
  const count = Math.max(1, problems.length)
  const fix = restartHow === 'compose' ? 'ui.needs.fixEnvCompose' : 'ui.needs.fixEnvPanel'
  return (
    <Page>
      <PageHeader title={title ?? <NavLabel fallback={t('ui.needs.title')} />} />
      <Section tone="warning" title={t('ui.needs.title')}>
        <div className="flex max-w-[65ch] flex-col gap-3 text-sm text-pretty">
          <p>{about}</p>
          {failed ? (
            <p>{t('ui.needs.checkFailed')}</p>
          ) : (
            <>
              <p>{t('ui.needs.body')}</p>
              <ul className="flex flex-col gap-1.5 pl-1">
                {problems.map((problem) => (
                  <li key={problem} className="flex gap-2">
                    <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-warning" />
                    <span className="min-w-0">{withNameChips(problem)}</span>
                  </li>
                ))}
              </ul>
              <p className="text-muted-foreground">{t.rich(fix, { count, code: chip })}</p>
            </>
          )}
          {help && (
            <div className="pt-1">
              <Button href={help} icon="circle-help" fullWidth="phone">
                {t('ui.needs.help', { count })}
              </Button>
            </div>
          )}
        </div>
      </Section>
    </Page>
  )
}
