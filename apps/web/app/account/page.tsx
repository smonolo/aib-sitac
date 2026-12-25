'use client'

import Link from 'next/link'
import { IncidentList } from '@/components/IncidentList'
import { PageHeading } from '@/components/layout/PageShell'
import { buttonVariants } from '@/components/ui/button'
import { listOwnIncidents } from '@/lib/account-api'
import { t } from '@/lib/i18n'
import { cn } from '@/lib/utils'

export default function AccountPage() {
  const c = t()
  return (
    <div className="flex flex-col gap-10">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <PageHeading title={c.accountIncidents} lead={c.accountIncidentsLead} />
        <Link href="/" className={cn(buttonVariants(), 'md:px-6')}>
          {c.accountIncidentsNew}
        </Link>
      </div>
      <div className="rounded-aib bg-aib-surface p-4 sm:p-6 dark:bg-aib-surface-dark">
        <IncidentList
          title={c.incidentsTitle}
          empty={c.accountIncidentsEmpty}
          load={listOwnIncidents}
          manageable
        />
      </div>
    </div>
  )
}
