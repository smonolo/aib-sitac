'use client'

import { CreateIncidentForm } from '@/components/CreateIncidentForm'
import { PageHeading } from '@/components/layout/PageShell'
import { useCopy } from '@/components/LocaleProvider'

export default function NewIncidentPage() {
  const c = useCopy()
  return (
    <>
      <PageHeading title={c.createTitle} lead={c.createLead} />
      <CreateIncidentForm />
    </>
  )
}
