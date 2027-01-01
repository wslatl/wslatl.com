import { notFound } from 'next/navigation'
import { admin } from '@/platform/admin/app'
import { ActionButton } from '@/platform/admin/ui/action/action-button'
import { StatusBadge } from '@/platform/admin/ui/badge'
import { Button } from '@/platform/admin/ui/button'
import { DescriptionList } from '@/platform/admin/ui/description-list'
import { InlineAlert } from '@/platform/admin/ui/inline-alert'
import { Page } from '@/platform/admin/ui/page'
import { PageHeader } from '@/platform/admin/ui/page-header'
import { RelativeTime } from '@/platform/admin/ui/relative-time'
import { Section } from '@/platform/admin/ui/section'
import { isId, statusSet } from '@/app/admin/_careers/admin'
import { getApplication, KEEP_DAYS, listRoles } from '@/lib/careers/store'
import { applicationStatuses, billingStaffInvite } from '@/lib/careers/types'

export const generateMetadata = admin.titled('Application')

/** Applicant text as written: React escapes it, and the newlines stay. */
function Written({ text }: { text: string }) {
  return <p className="whitespace-pre-wrap break-words">{text}</p>
}

export default async function ApplicationPage({ params }: { params: Promise<{ id: string }> }) {
  const { user } = await admin.signedInPage()
  const { id } = await params
  if (!isId(id)) notFound()
  const application = await getApplication(id)
  if (!application) notFound()
  const { personal } = application
  const name = personal?.name ?? 'Cannot be read'
  const billingRole = (await listRoles()).find((role) => role.id === application.roleId)?.billingRole

  return (
    <Page>
      <PageHeader
        title={name}
        titleKind="data"
        breadcrumbs={[{ label: 'Applications', href: '/admin/careers' }]}
        status={<StatusBadge status={application.status} set={statusSet} size="md" />}
        meta={
          <>
            {application.roleTitle}, sent <RelativeTime value={application.createdAt} form="long" />
          </>
        }
      />
      {!personal && (
        <InlineAlert tone="danger" title="This application cannot be read">
          CAREERS_KEY is missing or is not the key it was stored with. Set the original key in the panel&apos;s startup variables and restart.
        </InlineAlert>
      )}
      {personal && (
        <Section title="Details">
          <DescriptionList
            items={[
              { term: 'Role', value: application.roleTitle },
              { term: 'Name', value: personal.name },
              { term: 'Email', value: personal.email, copy: personal.email },
              { term: 'Time zone', value: personal.timezone },
              { term: 'Discord', value: personal.discord || null, copy: personal.discord || undefined },
            ]}
          />
        </Section>
      )}
      {personal && (
        <Section title="Experience">
          <Written text={personal.experience} />
        </Section>
      )}
      {personal && (
        <Section title="Why them">
          <Written text={personal.why} />
        </Section>
      )}
      <Section
        title="Status"
        description={
          application.decidedAt
            ? `Decided ${new Date(application.decidedAt).toISOString().slice(0, 10)}. It is deleted ${KEEP_DAYS} days after the decision.`
            : `Accepting or declining starts the ${KEEP_DAYS} days after which it is deleted.`
        }
      >
        <div className="flex flex-wrap gap-2">
          {applicationStatuses
            .filter((status) => status !== application.status)
            .map((status) => (
              <ActionButton
                key={status}
                variant="secondary"
                action={{
                  kind: 'post',
                  label: `Mark ${statusSet[status].label.toLowerCase()}`,
                  route: '/admin/api/careers/status',
                  body: { id: application.id, status },
                  done: { toast: `Marked ${statusSet[status].label.toLowerCase()}.`, refresh: true },
                }}
              />
            ))}
        </div>
      </Section>
      {application.status === 'accepted' && billingRole && (
        <Section
          title="Next: their billing login"
          description={
            billingRole === 'none'
              ? 'This role needs no billing login: the work is done outside billing.'
              : 'Open billing staff opens Invite staff with this role picked. Enter their name and email, and check the Access until date (14 days for a trial).'
          }
        >
          {billingRole !== 'none' && (
            <div className="flex flex-wrap items-center gap-3">
              <code className="font-mono text-sm">{billingRole}</code>
              <Button variant="secondary" href={billingStaffInvite(billingRole)} external>
                Open billing staff
              </Button>
            </div>
          )}
        </Section>
      )}
      {user.mayUpdate && (
        <Section title="Delete" tone="danger" description="Removes it from the file at once. It cannot be undone.">
          <ActionButton
            action={{
              kind: 'post',
              label: 'Delete application',
              route: '/admin/api/careers/delete',
              body: { id: application.id },
              tone: 'danger',
              confirm: {
                title: `Delete the application from ${name}?`,
                body: 'It is removed for good. This cannot be undone.',
                confirmLabel: 'Delete application',
                pendingLabel: 'Deleting',
              },
              done: { toast: 'Application deleted.', redirect: '/admin/careers' },
            }}
          />
        </Section>
      )}
    </Page>
  )
}
