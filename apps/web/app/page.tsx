'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { DEFAULT_CENTER, type SitacIncident } from '@aib-sitac/core'
import { AboutDialog } from '@/components/AboutDialog'
import { ActorDialog } from '@/components/ActorDialog'
import { BrandTitle } from '@/components/BrandTitle'
import { CardPage } from '@/components/CardPage'
import { AppIcon } from '@/components/icons/app-icon'
import { ThemeToggle } from '@/components/ThemeToggle'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { createIncident, listIncidents } from '@/lib/api'
import { errorMessage } from '@/lib/error-message'
import { formatPageOf, t } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { formatTs, readActor, writePassphrase } from '@/lib/storage'

const PAGE_SIZE = 5

type HomeMode = 'open' | 'create'

export default function HomePage() {
  const router = useRouter()
  const c = t()
  const [mode, setMode] = useState<HomeMode>('open')
  const [title, setTitle] = useState('')
  const [passphrase, setPassphrase] = useState('')
  const [incidents, setIncidents] = useState<SitacIncident[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [total, setTotal] = useState(0)
  const [searchQ, setSearchQ] = useState('')
  const [draftQ, setDraftQ] = useState('')
  const [listLoading, setListLoading] = useState(true)
  const [listError, setListError] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [aboutOpen, setAboutOpen] = useState(false)
  const [actorOpen, setActorOpen] = useState(false)
  const [profileActor, setProfileActor] = useState('')

  useEffect(() => {
    setProfileActor(readActor())
  }, [])

  useEffect(() => {
    if (mode !== 'open') return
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
        setTotal(result.total)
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
  }, [mode, searchQ, page])

  useEffect(() => {
    const handle = window.setTimeout(() => {
      const next = draftQ.trim()
      if (next === searchQ) return
      setSearchQ(next)
      setPage(1)
    }, 300)
    return () => window.clearTimeout(handle)
  }, [draftQ, searchQ])

  const goIncident = (id: string, pass?: string) => {
    if (pass) writePassphrase(id, pass)
    router.push(`/i/${id}`)
  }

  const onCreate = async (e: FormEvent) => {
    e.preventDefault()
    const nextPassphrase = passphrase.trim()
    if (nextPassphrase && nextPassphrase.length < 4) {
      setError(c.roomPassTooShort)
      return
    }
    setBusy(true)
    setError(null)
    try {
      let centerLng = DEFAULT_CENTER.lng
      let centerLat = DEFAULT_CENTER.lat
      if (navigator.geolocation) {
        try {
          const pos = await new Promise<GeolocationPosition>(
            (resolve, reject) => {
              navigator.geolocation.getCurrentPosition(resolve, reject, {
                timeout: 2500,
                maximumAge: 60_000,
              })
            }
          )
          centerLng = pos.coords.longitude
          centerLat = pos.coords.latitude
        } catch {}
      }
      const incident = await createIncident({
        title: title.trim() || 'Intervento',
        centerLng,
        centerLat,
        passphrase: nextPassphrase || null,
        createdBy: readActor().trim() || null,
      })
      goIncident(incident.id, nextPassphrase || undefined)
    } catch (err) {
      setError(errorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <CardPage>
      <div className="flex flex-col items-center gap-2.5 text-center">
        <BrandTitle size="home" />
        <p className="text-[13px] leading-snug text-aib-muted dark:text-aib-muted-dark">
          {c.tagline}
        </p>
        <p className="text-[13px] leading-snug font-semibold text-aib-fg dark:text-aib-fg-inverse">
          {c.testNotice}
        </p>
      </div>

      <div
        className="grid grid-cols-2 gap-1 rounded-aib-sm bg-aib-track p-1 dark:bg-aib-track-dark"
        role="tablist"
        aria-label={c.brand}
      >
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'open'}
          onClick={() => setMode('open')}
          className={cn(
            'min-h-9 rounded-aib-sm px-3 text-[13px] font-medium transition-opacity pointer-coarse:min-h-11',
            mode === 'open'
              ? 'bg-aib-fg text-aib-fg-inverse dark:bg-aib-fg-inverse dark:text-aib-fg'
              : 'text-aib-muted hover:opacity-70 dark:text-aib-muted-dark'
          )}
        >
          {c.homeModeOpen}
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={mode === 'create'}
          onClick={() => setMode('create')}
          className={cn(
            'min-h-9 rounded-aib-sm px-3 text-[13px] font-medium transition-opacity pointer-coarse:min-h-11',
            mode === 'create'
              ? 'bg-aib-fg text-aib-fg-inverse dark:bg-aib-fg-inverse dark:text-aib-fg'
              : 'text-aib-muted hover:opacity-70 dark:text-aib-muted-dark'
          )}
        >
          {c.homeModeCreate}
        </button>
      </div>

      {mode === 'open' ? (
        <div
          className="flex flex-col gap-3"
          role="tabpanel"
          aria-label={c.homeModeOpen}
        >
          <Input
            value={draftQ}
            onChange={e => setDraftQ(e.target.value)}
            placeholder={c.incidentsSearch}
            aria-label={c.incidentsSearch}
          />
          <div className="overflow-hidden rounded-aib-sm bg-aib-canvas dark:bg-aib-canvas-inverse">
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
                      onClick={() => goIncident(incident.id)}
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
          {total > 0 ? (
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
        </div>
      ) : (
        <form
          onSubmit={e => void onCreate(e)}
          className="flex flex-col gap-4"
          role="tabpanel"
          aria-label={c.createTitle}
        >
          <div className="flex flex-col gap-2">
            <Label htmlFor="title">{c.titleLabel}</Label>
            <Input
              id="title"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder={c.titlePlaceholder}
              autoFocus
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="passphrase">{c.passphraseLabel}</Label>
            <Input
              id="passphrase"
              type="password"
              value={passphrase}
              onChange={e => setPassphrase(e.target.value)}
            />
            <p className="text-[12px] leading-snug text-aib-muted dark:text-aib-muted-dark">
              {c.passphraseHint}
            </p>
          </div>
          <Button type="submit" className="w-full" disabled={busy}>
            {busy ? c.loading : c.createCta}
          </Button>
          {error ? (
            <p className="aib-error" role="alert">
              {error}
            </p>
          ) : null}
        </form>
      )}

      <div className="flex items-center justify-between gap-2 border-t border-aib-border pt-4 dark:border-aib-border-dark">
        <div className="flex min-w-0 items-center gap-0.5">
          <Button
            type="button"
            variant="ghost"
            size="xs"
            className="gap-1.5 text-aib-muted dark:text-aib-muted-dark"
            onClick={() => setAboutOpen(true)}
          >
            <AppIcon name="help" size={14} />
            {c.aboutOpen}
          </Button>
          <ThemeToggle />
        </div>
        <Button
          type="button"
          variant="ghost"
          size="xs"
          className="max-w-[10rem] gap-1.5 text-aib-muted dark:text-aib-muted-dark"
          aria-label={c.actorDialogOpen}
          onClick={() => setActorOpen(true)}
        >
          <AppIcon name="user" size={14} />
          <span className="truncate">
            {profileActor.trim() || c.actorDialogOpen}
          </span>
        </Button>
      </div>
      <AboutDialog open={aboutOpen} onClose={() => setAboutOpen(false)} />
      <ActorDialog
        open={actorOpen}
        onClose={() => setActorOpen(false)}
        onChange={setProfileActor}
      />
    </CardPage>
  )
}
