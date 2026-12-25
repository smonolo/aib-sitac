'use client'

import { useId, useState } from 'react'
import Link from 'next/link'
import type {
  ListIncidentsQuery,
  ListIncidentsResult,
  SitacIncident,
} from '@aib-sitac/core'
import { AppIcon } from '@/components/icons/app-icon'
import { Pagination } from '@/components/Pagination'
import { RoomSettingsDialog } from '@/components/RoomSettingsDialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { formatTemplate, t } from '@/lib/i18n'
import { formatTs } from '@/lib/storage'
import { usePagedList } from '@/lib/use-paged-list'

const PAGE_SIZE = 6

type Props = {
  title: string
  empty: string
  load: (query: ListIncidentsQuery) => Promise<ListIncidentsResult>
  manageable?: boolean
}

export function IncidentList({
  title,
  empty,
  load,
  manageable = false,
}: Props) {
  const c = t()
  const titleId = useId()
  const list = usePagedList(load, PAGE_SIZE)
  const [managed, setManaged] = useState<SitacIncident | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const replaceIncident = (updated: SitacIncident) => {
    setManaged(updated)
    list.setItems(items =>
      items.map(item => (item.id === updated.id ? updated : item))
    )
  }

  return (
    <section className="flex flex-col gap-4" aria-labelledby={titleId}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2 id={titleId} className="text-[20px] font-bold tracking-[-0.4px]">
          {title}
        </h2>
        <Input
          type="search"
          value={list.search}
          onChange={e => list.setSearch(e.target.value)}
          placeholder={c.incidentsSearch}
          aria-label={c.incidentsSearch}
          className="sm:max-w-64"
        />
      </div>
      <div className="overflow-hidden rounded-aib bg-aib-canvas dark:bg-aib-canvas-inverse">
        {list.loading ? (
          <p className="p-3 text-[13px] text-aib-muted dark:text-aib-muted-dark">
            {c.loading}
          </p>
        ) : list.error ? (
          <p className="aib-error m-3" role="alert">
            {list.error}
          </p>
        ) : list.items.length === 0 ? (
          <p className="p-3 text-[13px] text-aib-muted dark:text-aib-muted-dark">
            {empty}
          </p>
        ) : (
          <ul className="divide-y divide-aib-border dark:divide-aib-border-dark">
            {list.items.map(incident => (
              <li key={incident.id} className="flex items-center">
                <Link
                  href={`/i/${incident.id}`}
                  prefetch={false}
                  className="aib-list-row min-w-0 flex-1 rounded-none"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[15px] font-semibold text-aib-fg dark:text-aib-fg-inverse">
                      {incident.title}
                    </span>
                    <span className="mt-0.5 block truncate text-[12px] leading-snug text-aib-muted dark:text-aib-muted-dark">
                      <time className="font-mono tracking-tight">
                        {formatTs(incident.createdAt)}
                      </time>
                      {incident.createdBy ? ` · ${incident.createdBy}` : ''}
                    </span>
                  </span>
                  {incident.hasPassphrase ? (
                    <span
                      className="inline-flex text-aib-muted dark:text-aib-muted-dark"
                      role="img"
                      aria-label={c.incidentsLocked}
                    >
                      <AppIcon name="lock" size={14} />
                    </span>
                  ) : null}
                </Link>
                {manageable ? (
                  <Button
                    type="button"
                    variant="ghost"
                    size="xs"
                    className="mr-2 min-h-11 min-w-11"
                    aria-label={formatTemplate(c.accountManage, {
                      name: incident.title,
                    })}
                    onClick={() => {
                      setManaged(incident)
                      setSettingsOpen(true)
                    }}
                  >
                    <AppIcon name="settings" size={16} />
                  </Button>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
      <Pagination
        page={list.page}
        totalPages={list.totalPages}
        disabled={list.loading}
        onChange={list.setPage}
      />
      {managed ? (
        <RoomSettingsDialog
          open={settingsOpen}
          incident={managed}
          passphrase={null}
          onClose={() => setSettingsOpen(false)}
          onIncidentChange={replaceIncident}
          onDeleted={() => {
            setSettingsOpen(false)
            list.reload()
          }}
        />
      ) : null}
    </section>
  )
}
