import { notFound } from 'next/navigation'
import { admin } from '@/platform/admin/app'
import { Field } from '@/platform/admin/ui/form/field'
import { Form } from '@/platform/admin/ui/form/form'
import { Select } from '@/platform/admin/ui/form/select'
import { Switch } from '@/platform/admin/ui/form/switch'
import { TextInput } from '@/platform/admin/ui/form/text-input'
import { Textarea } from '@/platform/admin/ui/form/textarea'
import { Page } from '@/platform/admin/ui/page'
import { PageHeader } from '@/platform/admin/ui/page-header'
import { Section } from '@/platform/admin/ui/section'
import { isId } from '@/app/admin/_careers/admin'
import { roleLanguages, roleLimits } from '@/lib/careers/roles'
import { listRoles } from '@/lib/careers/store'
import { billingRoles } from '@/lib/careers/types'

export const generateMetadata = admin.titled('Role')

export default async function RolePage({ params }: { params: Promise<{ id: string }> }) {
  await admin.signedInPage()
  const { id } = await params
  const isNew = id === 'new'
  if (!isNew && !isId(id)) notFound()
  const role = isNew ? null : (await listRoles()).find((entry) => entry.id === id)
  if (!isNew && !role) notFound()

  const initialValues: Record<string, string | boolean> = { open: role?.open ?? true, billingRole: role?.billingRole ?? 'none' }
  for (const { code } of roleLanguages) {
    initialValues[`title.${code}`] = role?.title[code] ?? ''
    initialValues[`summary.${code}`] = role?.summary[code] ?? ''
  }

  return (
    <Page width="narrow">
      <PageHeader
        title={isNew ? 'Add role' : role!.title.en}
        titleKind={isNew ? 'page' : 'data'}
        breadcrumbs={[
          { label: 'Applications', href: '/admin/careers' },
          { label: 'Open roles', href: '/admin/careers/roles' },
        ]}
        description="English is required. A language left empty shows the English words. Say nothing about pay: whether roles are paid is not decided."
      />
      <Form
        action={isNew ? '/admin/api/careers/role' : `/admin/api/careers/role?id=${role!.id}`}
        initialValues={initialValues}
        submitLabel={isNew ? 'Add role' : 'Save role'}
        onDone={{ redirect: '/admin/careers/roles' }}
        warnOnLeave
      >
        <Section title="On /careers">
          <Switch name="open" label="Open" description="Listed on /careers and offered in the form." defaultChecked={role?.open ?? true} />
        </Section>
        <Section title="Billing panel">
          <Field
            name="billingRole"
            label="Staff role for the trial"
            help="The billing role someone hired for this is invited with. None for work done outside billing. After the trial you can move them to a wider role in billing."
          >
            <Select options={Object.entries(billingRoles).map(([value, label]) => ({ value, label }))} defaultValue={role?.billingRole ?? 'none'} />
          </Field>
        </Section>
        {roleLanguages.map(({ code, label }) => (
          <Section key={code} title={label}>
            <Field name={`title.${code}`} label="Title" optional={code !== 'en'}>
              <TextInput defaultValue={role?.title[code] ?? ''} maxLength={roleLimits.title} />
            </Field>
            <Field name={`summary.${code}`} label="Summary" optional={code !== 'en'}>
              <Textarea defaultValue={role?.summary[code] ?? ''} maxLength={roleLimits.summary} rows={3} />
            </Field>
          </Section>
        ))}
      </Form>
    </Page>
  )
}
