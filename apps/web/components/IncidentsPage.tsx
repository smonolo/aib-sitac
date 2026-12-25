import type { ComponentProps } from 'react'
import Link from 'next/link'
import { IncidentList } from '@/components/IncidentList'
import { PageHeading } from '@/components/layout/PageShell'
import { buttonVariants } from '@/components/ui/button'
import { t } from '@/lib/i18n'
import { cn } from '@/lib/utils'

type Props = ComponentProps<typeof IncidentList> & {
  lead: string
  notice?: string
}

export function IncidentsPage({ lead, notice, ...list }: Props) {
  const c = t()
  return (
    <div className="flex flex-col gap-8 sm:gap-10">
      <div className="flex flex-col gap-6 md:flex-row md:items-end md:justify-between">
        <div className="flex flex-col gap-3">
          <PageHeading title={list.title} lead={lead} />
          {notice ? (
            <p className="text-[15px] font-semibold">{notice}</p>
          ) : null}
        </div>
        <Link href="/new" className={cn(buttonVariants(), 'md:px-6')}>
          {c.createTitle}
        </Link>
      </div>
      <IncidentList {...list} />
    </div>
  )
}
