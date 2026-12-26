'use client'

import { useRef, useState } from 'react'
import Link from 'next/link'
import type {
  ListIncidentsQuery,
  ListIncidentsResult,
  SitacIncident,
} from '@aib-sitac/core'
import { AppIcon } from '@/components/icons/app-icon'
import { Pagination } from '@/components/Pagination'
import { RoomSettingsDialog } from '@/components/RoomSettingsDialog'
import { IconButton } from '@/components/ui/icon-button'
import { Input } from '@/components/ui/input'
import { formatTemplate } from '@/lib/i18n'
import { useCopy } from '@/components/LocaleProvider'
import { formatTs } from '@/lib/storage'
import {
  SEARCH_MAX_LENGTH,
  usePagedList,
  useUrlPosition,
} from '@/lib/use-paged-list'
import { cn } from '@/lib/utils'

const PAGE_SIZE = 20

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
  const c = useCopy()
  const list = usePagedList(load, PAGE_SIZE, useUrlPosition())
  const sectionRef = useRef<HTMLElement>(null)
  const [managed, setManaged] = useState<SitacIncident | null>(null)
  const [settingsOpen, setSettingsOpen] = useState(false)

  const replaceIncident = (updated: SitacIncident) => {
    setManaged(updated)
    list.setItems(items =>
      items.map(item => (item.id === updated.id ? updated : item))
    )
  }

  return (
    <section
      ref={sectionRef}
      className="flex scroll-mt-4 flex-col gap-3"
      aria-label={title}
    >
      <Input
        type="search"
        value={list.search}
        onChange={e => list.setSearch(e.target.value)}
        placeholder={c.incidentsSearch}
        aria-label={c.incidentsSearch}
        maxLength={SEARCH_MAX_LENGTH}
        className="sm:max-w-72"
      />
      <div
        aria-busy={list.loading}
        className="overflow-hidden rounded-aib bg-aib-surface dark:bg-aib-surface-dark"
      >
        {list.loading && list.items.length === 0 ? (
          <p className="p-3 text-[0.8125rem] text-aib-muted dark:text-aib-muted-dark">
            {c.loading}
          </p>
        ) : list.error ? (
          <p className="aib-error m-3" role="alert">
            {list.error}
          </p>
        ) : list.items.length === 0 ? (
          <p className="p-3 text-[0.8125rem] text-aib-muted dark:text-aib-muted-dark">
            {list.q ? c.incidentsEmpty : empty}
          </p>
        ) : (
          <ul
            className={cn(
              'divide-y divide-aib-border transition-opacity dark:divide-aib-border-dark',
              list.loading && 'opacity-50'
            )}
          >
            {list.items.map(incident => (
              <li key={incident.id} className="flex items-center">
                <Link
                  href={`/i/${incident.id}`}
                  prefetch={false}
                  className="aib-list-row min-w-0 flex-1 rounded-none"
                >
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-[0.9375rem] font-semibold text-aib-fg dark:text-aib-fg-inverse">
                      {incident.title}
                    </span>
                    <span className="mt-0.5 block truncate text-[0.8125rem] leading-snug text-aib-muted dark:text-aib-muted-dark">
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
                  <IconButton
                    className="mr-2"
                    aria-label={formatTemplate(c.accountManage, {
                      name: incident.title,
                    })}
                    onClick={() => {
                      setManaged(incident)
                      setSettingsOpen(true)
                    }}
                  >
                    <AppIcon name="settings" size={16} />
                  </IconButton>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </div>
      <Pagination
        page={list.page}
        totalPages={list.totalPages}
        range={list.error ? null : list.range}
        onChange={page => {
          list.setPage(page)
          sectionRef.current?.scrollIntoView()
        }}
      />
      {managed ? (
        <RoomSettingsDialog
          open={settingsOpen}
          incident={managed}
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
