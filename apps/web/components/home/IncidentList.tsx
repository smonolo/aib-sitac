'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import type { SitacIncident } from '@aib-sitac/core'
import { AppIcon } from '@/components/icons/app-icon'
import { Input } from '@/components/ui/input'
import { listIncidents } from '@/lib/api'
import { errorMessage } from '@/lib/error-message'
import { formatPageOf, t } from '@/lib/i18n'
import { formatTs } from '@/lib/storage'

const PAGE_SIZE = 6

export function IncidentList() {
  const c = t()
  const router = useRouter()
  const [incidents, setIncidents] = useState<SitacIncident[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [searchQ, setSearchQ] = useState('')
  const [draftQ, setDraftQ] = useState('')
  const [listLoading, setListLoading] = useState(true)
  const [listError, setListError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    async function load() {
      setListLoading(true)
      setListError(null)
      try {
        const result = await listIncidents({
          q: searchQ || undefined,
          page,
          pageSize: PAGE_SIZE,
        })
        if (cancelled) return
        setIncidents(result.items)
        setTotalPages(result.totalPages)
        if (result.page !== page) setPage(result.page)
      } catch (err) {
        if (!cancelled) setListError(errorMessage(err))
      } finally {
        if (!cancelled) setListLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [searchQ, page])

  useEffect(() => {
    const handle = window.setTimeout(() => {
      const next = draftQ.trim()
      if (next === searchQ) return
      setSearchQ(next)
      setPage(1)
    }, 300)
    return () => window.clearTimeout(handle)
  }, [draftQ, searchQ])

  return (
    <section className="flex flex-col gap-4" aria-labelledby="incidents-title">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <h2
          id="incidents-title"
          className="text-[20px] font-bold tracking-[-0.4px]"
        >
          {c.incidentsTitle}
        </h2>
        <Input
          type="search"
          value={draftQ}
          onChange={e => setDraftQ(e.target.value)}
          placeholder={c.incidentsSearch}
          aria-label={c.incidentsSearch}
          className="sm:max-w-64"
        />
      </div>
      <div className="overflow-hidden rounded-aib bg-aib-canvas dark:bg-aib-canvas-inverse">
        {listLoading ? (
          <p className="p-3 text-[13px] text-aib-muted dark:text-aib-muted-dark">
            {c.loading}
          </p>
        ) : listError ? (
          <p className="aib-error m-3" role="alert">
            {listError}
          </p>
        ) : incidents.length === 0 ? (
          <p className="p-3 text-[13px] text-aib-muted dark:text-aib-muted-dark">
            {c.incidentsEmpty}
          </p>
        ) : (
          <ul className="divide-y divide-aib-border dark:divide-aib-border-dark">
            {incidents.map(incident => (
              <li key={incident.id}>
                <button
                  type="button"
                  onClick={() => router.push(`/i/${incident.id}`)}
                  className="aib-list-row rounded-none"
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
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
      {totalPages > 1 ? (
        <div className="flex items-center gap-1">
          <button
            type="button"
            disabled={page <= 1 || listLoading}
            onClick={() => setPage(p => Math.max(1, p - 1))}
            className="aib-quiet-btn flex-1"
          >
            {c.incidentsPrev}
          </button>
          <span className="shrink-0 px-1.5 text-[12px] text-aib-muted tabular-nums dark:text-aib-muted-dark">
            {formatPageOf(page, totalPages)}
          </span>
          <button
            type="button"
            disabled={page >= totalPages || listLoading}
            onClick={() => setPage(p => Math.min(totalPages, p + 1))}
            className="aib-quiet-btn flex-1"
          >
            {c.incidentsNext}
          </button>
        </div>
      ) : null}
    </section>
  )
}
