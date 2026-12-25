import { formatPageOf, t } from '@/lib/i18n'

type Props = {
  page: number
  totalPages: number
  disabled: boolean
  onChange: (page: number) => void
}

export function Pagination({ page, totalPages, disabled, onChange }: Props) {
  const c = t()
  if (totalPages <= 1) return null
  return (
    <div className="flex items-center gap-1">
      <button
        type="button"
        disabled={page <= 1 || disabled}
        onClick={() => onChange(page - 1)}
        className="aib-quiet-btn flex-1"
      >
        {c.incidentsPrev}
      </button>
      <span className="shrink-0 px-1.5 text-[12px] text-aib-muted tabular-nums dark:text-aib-muted-dark">
        {formatPageOf(page, totalPages)}
      </span>
      <button
        type="button"
        disabled={page >= totalPages || disabled}
        onClick={() => onChange(page + 1)}
        className="aib-quiet-btn flex-1"
      >
        {c.incidentsNext}
      </button>
    </div>
  )
}
