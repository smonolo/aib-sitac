'use client'

import { IncidentsPage } from '@/components/IncidentsPage'
import { PageShell } from '@/components/layout/PageShell'
import { listIncidents } from '@/lib/api'
import { t } from '@/lib/i18n'

export default function HomePage() {
  const c = t()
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
