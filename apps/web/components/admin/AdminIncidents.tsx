'use client'

import { useCallback, useState } from 'react'
import Link from 'next/link'
import {
  ADMIN_INCIDENT_FILTERS,
  type AdminIncident,
  type AdminIncidentFilter,
} from '@aib-sitac/core'
import {
  AdminTable,
  type AdminBatchAction,
  type AdminColumn,
} from '@/components/admin/AdminTable'
import { AppIcon } from '@/components/icons/app-icon'
import {
  deleteAdminIncidents,
  expireAdminIncidents,
  listAdminIncidents,
} from '@/lib/admin-api'
import { t } from '@/lib/i18n'
import { formatTs } from '@/lib/storage'
import type { PageQuery } from '@/lib/use-paged-list'
import { cn } from '@/lib/utils'

const c = t()

const COLUMNS: AdminColumn<AdminIncident>[] = [
  {
    label: c.adminColTitle,
    render: incident => (
      <span className="flex min-w-0 items-center gap-1.5">
        <Link
          href={`/i/${incident.id}`}
          prefetch={false}
          className="aib-link truncate font-semibold"
        >
          {incident.title}
        </Link>
        {incident.hasPassphrase ? (
          <span role="img" aria-label={c.incidentsLocked}>
            <AppIcon name="lock" size={14} />
          </span>
        ) : null}
      </span>
    ),
  },
  {
    label: c.adminColOwner,
    render: incident => incident.ownerEmail ?? incident.createdBy ?? '—',
  },
  {
    label: c.adminColCreated,
    render: incident => <Moment value={incident.createdAt} />,
  },
  {
    label: c.adminColActivity,
    render: incident => <Moment value={incident.lastActivityAt} />,
  },
  {
    label: c.adminColChanges,
    render: incident => <span className="font-mono">{incident.changes}</span>,
  },
  {
    label: c.adminColSize,
    render: incident => (
      <span className="font-mono">{Math.ceil(incident.bytes / 1024)}</span>
    ),
  },
  {
    label: c.adminColExpires,
    render: incident =>
      incident.expiresAt ? <Moment value={incident.expiresAt} /> : '—',
  },
]

const DELETE: AdminBatchAction = {
  label: c.adminDelete,
  title: c.adminDeleteIncidentsTitle,
  body: c.adminDeleteIncidentsBody,
  run: deleteAdminIncidents,
}

const EXPIRE: AdminBatchAction = {
  label: c.adminExpire,
  title: c.adminExpire,
  body: c.adminExpireBody,
  run: expireAdminIncidents,
}

function Moment({ value }: { value: string }) {
  return <time className="font-mono tracking-tight">{formatTs(value)}</time>
}

export function AdminIncidents({ onChanged }: { onChanged: () => void }) {
  const [filter, setFilter] = useState<AdminIncidentFilter>('all')
  const load = useCallback(
    (query: PageQuery) => listAdminIncidents({ ...query, filter }),
    [filter]
  )

  return (
    <div className="flex flex-col gap-3">
      <div
        role="group"
        aria-label={c.adminFilter}
        className="-ml-2.5 flex flex-wrap gap-1"
      >
        {ADMIN_INCIDENT_FILTERS.map(option => (
          <button
            key={option}
            type="button"
            aria-pressed={filter === option}
            onClick={() => setFilter(option)}
            className={cn(
              'aib-tool-btn',
              filter === option
                ? 'bg-aib-surface-muted dark:bg-aib-surface-muted-dark'
                : 'aib-tool-btn-idle'
            )}
          >
            {c.adminFilters[option]}
          </button>
        ))}
      </div>
      <AdminTable
        key={filter}
        columns={COLUMNS}
        actions={filter === 'legacy' ? [EXPIRE, DELETE] : [DELETE]}
        searchLabel={c.adminSearchIncidents}
        itemName={incident => incident.title}
        load={load}
        onChanged={onChanged}
      />
    </div>
  )
}
