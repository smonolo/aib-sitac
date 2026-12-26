import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'next/navigation'
import type { Page } from '@aib-sitac/core'
import { accountErrorMessage } from './account-error'

const SEARCH_DELAY_MS = 300
export const SEARCH_MAX_LENGTH = 200
const NO_ITEMS: never[] = []

export type PageQuery = { q: string; page: number; pageSize: number }

type Position = { q: string; page: number }
type PositionState = [Position, (next: Position) => void]

export function useLocalPosition(initialSearch = ''): PositionState {
  return useState<Position>({ q: initialSearch, page: 1 })
}

export function useUrlPosition(): PositionState {
  const params = useSearchParams()
  const q = (params?.get('q') ?? '').trim().slice(0, SEARCH_MAX_LENGTH)
  const pageParam = params?.get('page') ?? ''
  const page = /^[1-9]\d{0,5}$/.test(pageParam) ? Number(pageParam) : 1

  const setPosition = useCallback(
    (next: Position) => {
      const search = new URLSearchParams()
      if (next.q) search.set('q', next.q)
      if (next.page > 1) search.set('page', String(next.page))
      const query = search.toString()
      const url = `${window.location.pathname}${query ? `?${query}` : ''}`
      if (next.q === q) window.history.pushState(null, '', url)
      else window.history.replaceState(null, '', url)
    },
    [q]
  )

  return [{ q, page }, setPosition]
}

export function usePagedList<T>(
  load: (query: PageQuery) => Promise<Page<T>>,
  pageSize: number,
  [{ q, page }, setPosition]: PositionState
) {
  const [result, setResult] = useState<Page<T> | null>(null)
  const [draft, setDraft] = useState(q)
  const submitted = useRef(q)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    load({ q, page, pageSize })
      .then(next => {
        if (!cancelled) setResult(next)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(accountErrorMessage(err))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [load, page, pageSize, q, version])

  useEffect(() => {
    if (q === submitted.current) return
    submitted.current = q
    setDraft(q)
  }, [q])

  useEffect(() => {
    const next = draft.trim()
    if (next === q) return
    const handle = window.setTimeout(() => {
      submitted.current = next
      setPosition({ q: next, page: 1 })
    }, SEARCH_DELAY_MS)
    return () => window.clearTimeout(handle)
  }, [draft, q, setPosition])

  const reload = useCallback(() => setVersion(current => current + 1), [])

  const setItems = (update: (items: T[]) => T[]) =>
    setResult(current =>
      current ? { ...current, items: update(current.items) } : current
    )

  const items = result?.items ?? NO_ITEMS
  const totalPages = result?.totalPages ?? 1
  const offset = result ? (result.page - 1) * result.pageSize : 0

  return {
    items,
    setItems,
    page: Math.min(page, totalPages),
    setPage: (next: number) => setPosition({ q, page: next }),
    totalPages,
    range:
      result && items.length > 0
        ? {
            from: offset + 1,
            to: offset + items.length,
            total: result.total,
          }
        : null,
    q,
    search: draft,
    setSearch: setDraft,
    loading,
    error,
    reload,
  }
}
