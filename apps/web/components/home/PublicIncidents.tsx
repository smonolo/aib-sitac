'use client'

import { IncidentList } from '@/components/IncidentList'
import { listIncidents } from '@/lib/api'
import { t } from '@/lib/i18n'

export function PublicIncidents() {
  const c = t()
  return (
    <IncidentList
      title={c.incidentsTitle}
      empty={c.incidentsEmpty}
      load={listIncidents}
    />
  )
}
