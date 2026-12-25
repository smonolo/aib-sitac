import { useCallback, useEffect, useState } from 'react'
import type { Page } from '@aib-sitac/core'
import { errorMessage } from './error-message'

const SEARCH_DELAY_MS = 300

export type PageQuery = { q: string; page: number; pageSize: number }

export function usePagedList<T>(
  load: (query: PageQuery) => Promise<Page<T>>,
  pageSize: number
) {
  const [items, setItems] = useState<T[]>([])
  const [page, setPage] = useState(1)
  const [totalPages, setTotalPages] = useState(1)
  const [draft, setDraft] = useState('')
  const [q, setQ] = useState('')
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [version, setVersion] = useState(0)

  useEffect(() => {
    let cancelled = false
    setLoading(true)
    setError(null)
    load({ q, page, pageSize })
      .then(result => {
        if (cancelled) return
        setItems(result.items)
        setTotalPages(result.totalPages)
        setPage(result.page)
      })
      .catch((err: unknown) => {
        if (!cancelled) setError(errorMessage(err))
      })
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [load, page, pageSize, q, version])

  useEffect(() => {
    const handle = window.setTimeout(() => {
      const next = draft.trim()
      if (next === q) return
      setQ(next)
      setPage(1)
    }, SEARCH_DELAY_MS)
    return () => window.clearTimeout(handle)
  }, [draft, q])

  const reload = useCallback(() => setVersion(current => current + 1), [])

  return {
    items,
    setItems,
    page,
    setPage,
    totalPages,
    search: draft,
    setSearch: setDraft,
    loading,
    error,
    reload,
  }
}
