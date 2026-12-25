'use client'

import { IncidentsPage } from '@/components/IncidentsPage'
import { PageShell } from '@/components/layout/PageShell'
import { listIncidents } from '@/lib/api'
import { useCopy } from '@/components/LocaleProvider'

export default function HomePage() {
  const c = useCopy()
  return (
    <PageShell>
      <IncidentsPage
        title={c.incidentsTitle}
        lead={c.incidentsLead}
        notice={c.testNotice}
        empty={c.incidentsEmpty}
        load={listIncidents}
      />
    </PageShell>
  )
}
