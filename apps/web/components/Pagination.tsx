'use client'

import { AppIcon } from '@/components/icons/app-icon'
import { useCopy } from '@/components/LocaleProvider'
import { IconButton } from '@/components/ui/icon-button'
import { formatPageOf, formatTemplate } from '@/lib/i18n'
import { cn } from '@/lib/utils'
import { visiblePages } from '@/lib/visible-pages'

type Props = {
  page: number
  totalPages: number
  range: { from: number; to: number; total: number } | null
  onChange: (page: number) => void
}

export function Pagination({ page, totalPages, range, onChange }: Props) {
  const c = useCopy()
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
      <p
        role="status"
        className="text-[0.8125rem] text-aib-muted tabular-nums dark:text-aib-muted-dark"
      >
        {range
          ? formatTemplate(c.incidentsRange, {
              from: range.from.toLocaleString(c.numberFormat),
              to: range.to.toLocaleString(c.numberFormat),
              total: range.total.toLocaleString(c.numberFormat),
            })
          : null}
      </p>
      {totalPages > 1 ? (
        <nav aria-label={c.incidentsPages} className="flex items-center gap-1">
          <IconButton
            aria-label={c.incidentsPrev}
            disabled={page <= 1}
            onClick={() => onChange(page - 1)}
          >
            <AppIcon name="chevronLeft" size={18} />
          </IconButton>
          <span className="px-1.5 text-[0.8125rem] tabular-nums sm:hidden">
            {formatPageOf(c, page, totalPages)}
          </span>
          <ul className="hidden items-center gap-1 sm:flex">
            {visiblePages(page, totalPages).map((value, index) => (
              <li key={value ?? `gap-${index}`}>
                {value === null ? (
                  <span
                    aria-hidden
                    className="px-1 text-aib-muted dark:text-aib-muted-dark"
                  >
                    …
                  </span>
                ) : (
                  <IconButton
                    aria-label={formatTemplate(c.incidentsPage, {
                      page: value,
                    })}
                    aria-current={value === page ? 'page' : undefined}
                    className={cn(
                      'w-auto min-w-9 px-2 text-[0.8125rem] font-semibold tabular-nums pointer-coarse:w-auto pointer-coarse:min-w-11',
                      value === page &&
                        'bg-aib-surface-muted text-aib-fg dark:bg-aib-surface-muted-dark dark:text-aib-fg-inverse'
                    )}
                    onClick={() => {
                      if (value !== page) onChange(value)
                    }}
                  >
                    {value}
                  </IconButton>
                )}
              </li>
            ))}
          </ul>
          <IconButton
            aria-label={c.incidentsNext}
            disabled={page >= totalPages}
            onClick={() => onChange(page + 1)}
          >
            <AppIcon name="chevronRight" size={18} />
          </IconButton>
        </nav>
      ) : null}
    </div>
  )
}
