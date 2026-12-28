'use client'

import { useCallback, useEffect, useState } from 'react'
import type { AdminOverview } from '@aib-sitac/core'
import { AdminAlerts } from '@/components/admin/AdminAlerts'
import { AdminIncidents } from '@/components/admin/AdminIncidents'
import { AdminUsers } from '@/components/admin/AdminUsers'
import { DocumentTitle } from '@/components/DocumentTitle'
import { PageHeading, PageShell } from '@/components/layout/PageShell'
import { MessagePage } from '@/components/MessagePage'
import { accountErrorMessage } from '@/lib/account-error'
import { getAdminOverview } from '@/lib/admin-api'
import { isNotFoundError } from '@/lib/api'
import { formatTemplate } from '@/lib/i18n'
import { useCopy } from '@/components/LocaleProvider'
import { cn } from '@/lib/utils'

type Tab = 'incidents' | 'users' | 'alerts'

const MEGABYTE = 1024 * 1024

function formatSize(bytes: number, numberFormat: string): string {
  if (bytes < MEGABYTE) {
    return `${Math.ceil(bytes / 1024).toLocaleString(numberFormat)} kB`
  }
  const megabytes = (bytes / MEGABYTE).toLocaleString(numberFormat, {
    maximumFractionDigits: 1,
  })
  return `${megabytes} MB`
}

export default function AdminPage() {
  const c = useCopy()
  const [overview, setOverview] = useState<AdminOverview | null>(null)
  const [error, setError] = useState<unknown>(null)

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
        <DocumentTitle title={c.loading} />
        <p className="text-[0.9375rem] text-aib-muted dark:text-aib-muted-dark">
          {c.loading}
        </p>
      </PageShell>
    )
  }

  const { numberFormat } = c
  const figures = [
    { label: c.adminUsers, value: overview.users.toLocaleString(numberFormat) },
    {
      label: c.adminIncidents,
      value: overview.incidents.toLocaleString(numberFormat),
    },
    {
      label: c.adminUnowned,
      value: overview.unownedIncidents.toLocaleString(numberFormat),
    },
    {
      label: c.adminStorage,
      value: formatTemplate(c.adminStorageOf, {
        used: formatSize(overview.storageBytes, numberFormat),
        total: formatSize(overview.storageLimitBytes, numberFormat),
      }),
    },
  ]

  return (
    <PageShell>
      <div className="flex flex-col gap-6">
        <PageHeading title={c.adminTitle} />
        <dl className="grid grid-cols-2 gap-x-6 gap-y-5 border-y border-aib-border-strong py-4 md:grid-cols-4 dark:border-aib-border-dark">
          {figures.map(figure => (
            <div key={figure.label} className="flex flex-col gap-1">
              <dt className="text-[0.8125rem] text-aib-muted dark:text-aib-muted-dark">
                {figure.label}
              </dt>
              <dd className="text-[1.25rem] font-bold tracking-[-0.02em]">
                {figure.value}
              </dd>
            </div>
          ))}
        </dl>
        <AdminLists onChanged={loadOverview} />
      </div>
    </PageShell>
  )
}

function linkedFromAlert(): { user?: string; incident?: string } {
  const params = new URLSearchParams(window.location.search)
  return {
    user: params.get('user') ?? undefined,
    incident: params.get('incident') ?? undefined,
  }
}

function AdminLists({ onChanged }: { onChanged: () => void }) {
  const c = useCopy()
  const [linked] = useState(linkedFromAlert)
  const [tab, setTab] = useState<Tab>(linked.user ? 'users' : 'incidents')
  return (
    <div className="flex flex-col gap-4">
      <div
        role="group"
        aria-label={c.adminTitle}
        className="grid grid-cols-3 gap-1 rounded-aib-sm bg-aib-track p-1 sm:self-start dark:bg-aib-track-dark"
      >
        {(
          [
            { id: 'incidents', label: c.adminIncidents },
            { id: 'users', label: c.adminUsers },
            { id: 'alerts', label: c.adminAlerts },
          ] as const
        ).map(({ id, label }) => (
          <button
            key={id}
            type="button"
            aria-pressed={tab === id}
            onClick={() => setTab(id)}
            className={cn(
              'min-h-8 cursor-pointer touch-manipulation rounded-[0.5rem] px-3 text-[0.875rem] font-semibold transition-colors sm:px-5 pointer-coarse:min-h-11',
              tab === id
                ? 'bg-aib-fg text-aib-fg-inverse dark:bg-aib-fg-inverse dark:text-aib-fg'
                : 'text-aib-track-idle hover:text-aib-fg dark:text-aib-track-idle-dark dark:hover:text-aib-fg-inverse'
            )}
          >
            {label}
          </button>
        ))}
      </div>
      {tab === 'incidents' ? (
        <AdminIncidents initialSearch={linked.incident} onChanged={onChanged} />
      ) : tab === 'users' ? (
        <AdminUsers initialSearch={linked.user} onChanged={onChanged} />
      ) : (
        <AdminAlerts />
      )}
    </div>
  )
}
