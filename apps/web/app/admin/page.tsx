'use client'

import { useCallback, useEffect, useState } from 'react'
import type { AdminOverview } from '@aib-sitac/core'
import { AdminIncidents } from '@/components/admin/AdminIncidents'
import { AdminUsers } from '@/components/admin/AdminUsers'
import { PageHeading, PageShell } from '@/components/layout/PageShell'
import { MessagePage } from '@/components/MessagePage'
import { accountErrorMessage } from '@/lib/account-error'
import { getAdminOverview } from '@/lib/admin-api'
import { isNotFoundError } from '@/lib/api'
import { formatTemplate, t } from '@/lib/i18n'
import { cn } from '@/lib/utils'

type Tab = 'incidents' | 'users'

function megabytes(bytes: number): string {
  return (bytes / 1024 / 1024).toLocaleString('it-IT', {
    maximumFractionDigits: 1,
  })
}

export default function AdminPage() {
  const c = t()
  const [overview, setOverview] = useState<AdminOverview | null>(null)
  const [error, setError] = useState<unknown>(null)
  const [tab, setTab] = useState<Tab>('incidents')

  const loadOverview = useCallback(() => {
    setError(null)
    getAdminOverview().then(setOverview).catch(setError)
  }, [])

  useEffect(loadOverview, [loadOverview])

  if (error && isNotFoundError(error)) {
    return <MessagePage title={c.pageNotFoundTitle} body={c.pageNotFoundBody} />
  }
  if (error) {
    return (
      <MessagePage
        title={c.crashTitle}
        body={accountErrorMessage(error)}
        onRetry={loadOverview}
      />
    )
  }
  if (!overview) {
    return (
      <PageShell>
        <p className="text-[15px] text-aib-muted dark:text-aib-muted-dark">
          {c.loading}
        </p>
      </PageShell>
    )
  }

  const figures = [
    { label: c.adminUsers, value: overview.users.toLocaleString('it-IT') },
    {
      label: c.adminIncidents,
      value: overview.incidents.toLocaleString('it-IT'),
    },
    {
      label: c.adminTemporary,
      value: overview.temporaryIncidents.toLocaleString('it-IT'),
    },
    {
      label: c.adminLegacy,
      value: overview.legacyIncidents.toLocaleString('it-IT'),
    },
    {
      label: c.adminStorage,
      value: formatTemplate(c.adminStorageOf, {
        used: megabytes(overview.storageBytes),
        total: megabytes(overview.storageLimitBytes),
      }),
    },
  ]

  return (
    <PageShell>
      <div className="flex flex-col gap-10">
        <PageHeading title={c.adminTitle} />
        <dl className="grid grid-cols-2 gap-x-6 gap-y-5 border-y border-aib-border-strong py-6 md:grid-cols-5 dark:border-aib-border-dark">
          {figures.map(figure => (
            <div key={figure.label} className="flex flex-col gap-1">
              <dt className="text-[13px] text-aib-muted dark:text-aib-muted-dark">
                {figure.label}
              </dt>
              <dd className="text-[20px] font-bold tracking-[-0.4px]">
                {figure.value}
              </dd>
            </div>
          ))}
        </dl>
        <div className="flex flex-col gap-4">
          <div className="-ml-2.5 flex gap-1">
            {(
              [
                { id: 'incidents', label: c.adminIncidents },
                { id: 'users', label: c.adminUsers },
              ] as const
            ).map(({ id, label }) => (
              <button
                key={id}
                type="button"
                aria-pressed={tab === id}
                onClick={() => setTab(id)}
                className={cn(
                  'aib-tool-btn',
                  tab === id ? 'aib-tool-btn-active' : 'aib-tool-btn-idle'
                )}
              >
                {label}
              </button>
            ))}
          </div>
          {tab === 'incidents' ? (
            <AdminIncidents onChanged={loadOverview} />
          ) : (
            <AdminUsers onChanged={loadOverview} />
          )}
        </div>
      </div>
    </PageShell>
  )
}
