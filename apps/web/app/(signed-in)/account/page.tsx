'use client'

import { IncidentsPage } from '@/components/IncidentsPage'
import { listOwnIncidents } from '@/lib/account-api'
import { t } from '@/lib/i18n'

export default function OwnIncidentsPage() {
  const c = t()
  return (
    <IncidentsPage
      title={c.accountIncidents}
      lead={c.accountIncidentsLead}
      empty={c.accountIncidentsEmpty}
      load={listOwnIncidents}
      manageable
    />
  )
}
