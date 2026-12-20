import { admin } from '@/platform/admin/app'
import { StatusBadge } from '@/platform/admin/ui/badge'
import { Button } from '@/platform/admin/ui/button'
import { readListParams } from '@/platform/admin/ui/data/list'
import { Table, type Column } from '@/platform/admin/ui/data/table'
import { InlineAlert } from '@/platform/admin/ui/inline-alert'
import { Page } from '@/platform/admin/ui/page'
import { PageHeader } from '@/platform/admin/ui/page-header'
import { RelativeTime } from '@/platform/admin/ui/relative-time'
import { careersProblems, statusSet } from '@/app/admin/_careers/admin'
import { KEEP_DAYS, listApplications } from '@/lib/careers/store'
import type { Application } from '@/lib/careers/types'

export const generateMetadata = admin.titled('Applications')

const filters = [
  {
    key: 'status',
    label: 'Status',
    type: 'select',
    options: Object.entries(statusSet).map(([value, { label }]) => ({ value, label })),
  },
] as const

const nameOf = (row: Application) => row.personal?.name ?? 'Cannot be read'

const columns: Column<Application>[] = [
  { key: 'name', header: 'Name', rowHeader: true, card: 'title', sortable: true, cell: nameOf, secondary: (row) => row.personal?.email },
  { key: 'role', header: 'Role', card: 'subtitle', sortable: true, cell: (row) => row.roleTitle },
  { key: 'status', header: 'Status', card: 'badge', cell: (row) => <StatusBadge status={row.status} set={statusSet} /> },
  { key: 'sent', header: 'Sent', align: 'end', sortable: true, card: 'meta', cell: (row) => <RelativeTime value={row.createdAt} /> },
]

export default async function Applications({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await admin.signedInPage()
  const list = readListParams(await searchParams, { path: '/admin/careers', sorts: ['name', 'role', 'sent'], sort: { key: 'sent', dir: 'desc' }, filters: [...filters] })
  const problems = await careersProblems()
  let rows: Application[] = []
  let error: { title: string; detail: string } | null = null
  try {
    rows = await listApplications()
  } catch (caught) {
    error = { title: 'The applications could not be read', detail: caught instanceof Error ? caught.message : String(caught) }
  }

  return (
    <Page width="full">
      <PageHeader
        title="Applications"
        description={`Everyone who applied on /careers. Accepted and declined applications are deleted ${KEEP_DAYS} days after the decision.`}
        actions={
          <Button variant="secondary" href="/admin/careers/roles" icon="list">
            Open roles
          </Button>
        }
      />
      {problems.length > 0 && (
        <InlineAlert tone="warning" title="Careers is not fully set up">
          <ul className="list-disc pl-5">
            {problems.map((problem) => (
              <li key={problem}>{problem}</li>
            ))}
          </ul>
        </InlineAlert>
      )}
      <Table
        id="applications"
        caption="Applications"
        columns={columns}
        rows={rows}
        rowKey={(row) => row.id}
        rowLabel={nameOf}
        rowHref={(row) => `/admin/careers/${row.id}`}
        list={list}
        filtering="client"
        values={(row) => ({ name: nameOf(row), role: row.roleTitle, status: row.status, sent: row.createdAt })}
        total={rows.length}
        noun={(count) => (count === 1 ? '1 application' : `${count} applications`)}
        toolbar={{ search: { label: 'Search by name or role' }, filters: [...filters] }}
        pagination="pages"
        empty={{ noData: { title: 'No applications yet', body: 'Applications sent from /careers show up here.' } }}
        error={error}
      />
    </Page>
  )
}
