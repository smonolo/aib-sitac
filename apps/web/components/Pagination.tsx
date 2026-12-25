'use client'

import { formatPageOf } from '@/lib/i18n'
import { useCopy } from '@/components/LocaleProvider'

type Props = {
  page: number
  totalPages: number
  disabled: boolean
  onChange: (page: number) => void
}

export function Pagination({ page, totalPages, disabled, onChange }: Props) {
  const c = useCopy()
  if (totalPages <= 1) return null
  return (
    <div className="flex items-center justify-center gap-1">
      <button
        type="button"
        disabled={page <= 1 || disabled}
        onClick={() => onChange(page - 1)}
        className="aib-quiet-btn"
      >
        {c.incidentsPrev}
      </button>
      <span className="shrink-0 px-1.5 text-[0.8125rem] text-aib-muted tabular-nums dark:text-aib-muted-dark">
        {formatPageOf(c, page, totalPages)}
      </span>
      <button
        type="button"
        disabled={page >= totalPages || disabled}
        onClick={() => onChange(page + 1)}
        className="aib-quiet-btn"
      >
        {c.incidentsNext}
      </button>
    </div>
  )
}
