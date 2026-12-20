import { admin } from '@/platform/admin/app'
import type { ActionDescriptor, Separator } from '@/platform/admin/ui/action/types'
import { Badge } from '@/platform/admin/ui/badge'
import { Button } from '@/platform/admin/ui/button'
import { readListParams } from '@/platform/admin/ui/data/list'
import { Table, type Column } from '@/platform/admin/ui/data/table'
import { Page } from '@/platform/admin/ui/page'
import { PageHeader } from '@/platform/admin/ui/page-header'
import { listRoles } from '@/lib/careers/store'
import type { Role } from '@/lib/careers/types'

export const generateMetadata = admin.titled('Open roles')

const columns: Column<Role>[] = [
  { key: 'title', header: 'Role', rowHeader: true, card: 'title', cell: (row) => row.title.en, secondary: (row) => row.summary.en },
  { key: 'open', header: 'On /careers', card: 'badge', cell: (row) => <Badge tone={row.open ? 'success' : 'neutral'}>{row.open ? 'Open' : 'Closed'}</Badge> },
  { key: 'billing', header: 'Billing role', card: 'meta', cell: (row) => (row.billingRole === 'none' ? 'None' : <code className="font-mono text-sm">{row.billingRole}</code>) },
]

export default async function Roles({ searchParams }: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await admin.signedInPage()
  const list = readListParams(await searchParams, { path: '/admin/careers/roles' })
  const roles = await listRoles()

  return (
    <Page>
      <PageHeader
        title="Open roles"
        description="The roles /careers lists, in this order. A closed role stays here but is not shown or offered in the form."
        breadcrumbs={[{ label: 'Applications', href: '/admin/careers' }]}
        actions={
          <Button variant="primary" href="/admin/careers/roles/new" icon="plus">
            Add role
          </Button>
        }
      />
      <Table
        id="roles"
        caption="Roles"
        columns={columns}
        rows={roles}
        rowKey={(row) => row.id}
        rowLabel={(row) => row.title.en}
        rowHref={(row) => `/admin/careers/roles/${row.id}`}
        rowActions={(row): (ActionDescriptor | Separator)[] => [
          { kind: 'post', label: 'Move up', icon: 'arrow-up', route: '/admin/api/careers/role-move', body: { id: row.id, by: -1 }, done: { refresh: true } },
          { kind: 'post', label: 'Move down', icon: 'arrow-down', route: '/admin/api/careers/role-move', body: { id: row.id, by: 1 }, done: { refresh: true } },
          { kind: 'separator' },
          {
            kind: 'post',
            label: 'Remove role',
            tone: 'danger',
            route: '/admin/api/careers/role-delete',
            body: { id: row.id },
            confirm: {
              title: `Remove "${row.title.en}"?`,
              body: 'It goes from /careers and the form. Applications already sent for it keep its name.',
              confirmLabel: 'Remove role',
              pendingLabel: 'Removing',
            },
            done: { toast: 'Role removed.', refresh: true },
          },
        ]}
        list={list}
        total={roles.length}
        noun={(count) => (count === 1 ? '1 role' : `${count} roles`)}
        empty={{ noData: { title: 'No roles yet', body: '/careers says no roles are open until one is added.' } }}
      />
    </Page>
  )
}
