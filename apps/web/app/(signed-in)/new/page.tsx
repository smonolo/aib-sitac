import { CreateIncidentForm } from '@/components/CreateIncidentForm'
import { PageHeading } from '@/components/layout/PageShell'
import { t } from '@/lib/i18n'

export default function NewIncidentPage() {
  const c = t()
  return (
    <>
      <PageHeading title={c.createTitle} lead={c.createLead} />
      <CreateIncidentForm />
    </>
  )
}
