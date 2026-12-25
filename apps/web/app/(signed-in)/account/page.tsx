'use client'

import { IncidentsPage } from '@/components/IncidentsPage'
import { listOwnIncidents } from '@/lib/account-api'
import { useCopy } from '@/components/LocaleProvider'

export default function OwnIncidentsPage() {
  const c = useCopy()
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
