'use client'

import type { ComponentProps } from 'react'
import Link from 'next/link'
import { IncidentList } from '@/components/IncidentList'
import { PageHeading } from '@/components/layout/PageShell'
import { buttonVariants } from '@/components/ui/button'
import { useCopy } from '@/components/LocaleProvider'

type Props = ComponentProps<typeof IncidentList> & {
  lead: string
  notice?: string
}

export function IncidentsPage({ lead, notice, ...list }: Props) {
  const c = useCopy()
  return (
    <div className="flex flex-col gap-6 sm:gap-8">
      <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex flex-col gap-2">
          <PageHeading title={list.title} lead={lead} />
          {notice ? (
            <p className="text-[0.875rem] font-semibold">{notice}</p>
          ) : null}
        </div>
        <Link href="/new" className={buttonVariants()}>
          {c.createTitle}
        </Link>
      </div>
      <IncidentList {...list} />
    </div>
  )
}
