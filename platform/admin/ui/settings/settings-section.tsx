import { Section, type SectionProps } from '../section'
import { TestButton, TestResult, TestScope, type TestButtonProps } from '../form/test-button'

export type SettingsSectionProps = Omit<SectionProps, 'variant'> & {
  /** Something this section sets can be tried: the TestButton in its header, its result under the header until the next test. */
  test?: TestButtonProps
}

/**
 * One part of a settings page (the admin UI spec, 5.1 and 6.2): its title,
 * a sentence on what it does, a status badge for what is true now
 * ("Working", "Not set up"), the TestButton in its header where something
 * can be tried, and the test's result under the header, then its fields
 * 24px apart. The id is the anchor the page's section list links to.
 *
 * No hooks of its own: a server page draws it, and only the test is an
 * island.
 */
export function SettingsSection({ test, actions, children, ...props }: SettingsSectionProps) {
  if (!test) {
    return (
      <Section {...props} actions={actions}>
        <div className="flex flex-col gap-6">{children}</div>
      </Section>
    )
  }
  return (
    <TestScope uses={test.uses}>
      <Section
        {...props}
        actions={
          <>
            {actions}
            <TestButton {...test} />
          </>
        }
      >
        <TestResult />
        <div className="flex flex-col gap-6">{children}</div>
      </Section>
    </TestScope>
  )
}
