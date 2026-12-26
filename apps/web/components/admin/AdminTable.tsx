'use client'

import { useEffect, useState, type ReactNode } from 'react'
import type { Page } from '@aib-sitac/core'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { Pagination } from '@/components/Pagination'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { accountErrorMessage } from '@/lib/account-error'
import { formatTemplate } from '@/lib/i18n'
import { useCopy } from '@/components/LocaleProvider'
import {
  useLocalPosition,
  usePagedList,
  type PageQuery,
} from '@/lib/use-paged-list'

const PAGE_SIZE = 50

export type AdminColumn<T> = {
  label: string
  render: (item: T, reload: () => void) => ReactNode
}

export type AdminBatchAction = {
  label: string
  title: string
  body: string
  run: (ids: string[]) => Promise<unknown>
}

type Props<T> = {
  columns: AdminColumn<T>[]
  actions: AdminBatchAction[]
  searchLabel: string
  itemName: (item: T) => string
  load: (query: PageQuery) => Promise<Page<T>>
  onChanged: () => void
}

export function AdminTable<T extends { id: string }>({
  columns,
  actions,
  searchLabel,
  itemName,
  load,
  onChanged,
}: Props<T>) {
  const c = useCopy()
  const list = usePagedList(load, PAGE_SIZE, useLocalPosition())
  const [selected, setSelected] = useState<ReadonlySet<string>>(new Set())
  const [pending, setPending] = useState<AdminBatchAction | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => setSelected(new Set()), [list.items])

  const allSelected =
    list.items.length > 0 && selected.size === list.items.length

  const toggle = (id: string) => {
    const next = new Set(selected)
    if (!next.delete(id)) next.add(id)
    setSelected(next)
  }

  const runPending = async () => {
    if (!pending) return
    setBusy(true)
    setError(null)
    try {
      await pending.run([...selected])
      setConfirming(false)
      list.reload()
      onChanged()
    } catch (err) {
      setError(accountErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <Input
          type="search"
          value={list.search}
          onChange={e => list.setSearch(e.target.value)}
          placeholder={searchLabel}
          aria-label={searchLabel}
          className="md:max-w-80"
        />
        <div className="flex flex-wrap items-center gap-1.5">
          <p
            role="status"
            className="mr-1.5 text-[0.8125rem] text-aib-muted tabular-nums dark:text-aib-muted-dark"
          >
            {formatTemplate(c.adminSelected, { count: selected.size })}
          </p>
          {actions.map(action => (
            <Button
              key={action.label}
              type="button"
              variant="secondary"
              size="sm"
              disabled={selected.size === 0 || list.loading}
              onClick={() => {
                setError(null)
                setPending(action)
                setConfirming(true)
              }}
            >
              {action.label}
            </Button>
          ))}
        </div>
      </div>
      <div className="overflow-x-auto rounded-aib bg-aib-surface dark:bg-aib-surface-dark">
        <table className="w-full text-left text-[0.8125rem]">
          <thead className="text-aib-muted dark:text-aib-muted-dark">
            <tr>
              <th className="w-11 p-0">
                <SelectBox
                  label={c.adminSelectAll}
                  checked={allSelected}
                  onChange={() =>
                    setSelected(
                      new Set(allSelected ? [] : list.items.map(({ id }) => id))
                    )
                  }
                />
              </th>
              {columns.map(column => (
                <th
                  key={column.label}
                  className="px-3 py-3 font-medium whitespace-nowrap"
                >
                  {column.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-aib-border border-t border-aib-border dark:divide-aib-border-dark dark:border-aib-border-dark">
            {list.items.map(item => (
              <tr key={item.id}>
                <td className="p-0">
                  <SelectBox
                    label={formatTemplate(c.adminSelect, {
                      name: itemName(item),
                    })}
                    checked={selected.has(item.id)}
                    onChange={() => toggle(item.id)}
                  />
                </td>
                {columns.map(column => (
                  <td
                    key={column.label}
                    className="max-w-64 truncate px-3 py-2 whitespace-nowrap"
                  >
                    {column.render(item, list.reload)}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {list.error ? (
          <p className="aib-error m-3" role="alert">
            {list.error}
          </p>
        ) : list.items.length === 0 ? (
          <p className="p-3 text-[0.8125rem] text-aib-muted dark:text-aib-muted-dark">
            {list.loading ? c.loading : c.adminNone}
          </p>
        ) : null}
      </div>
      <Pagination
        page={list.page}
        totalPages={list.totalPages}
        range={list.range}
        onChange={list.setPage}
      />
      <ConfirmDialog
        open={confirming}
        title={pending?.title ?? ''}
        body={formatTemplate(pending?.body ?? '', { count: selected.size })}
        confirmLabel={pending?.label ?? ''}
        busy={busy}
        error={error}
        onConfirm={() => void runPending()}
        onCancel={() => setConfirming(false)}
      />
    </div>
  )
}

function SelectBox({
  label,
  checked,
  onChange,
}: {
  label: string
  checked: boolean
  onChange: () => void
}) {
  return (
    <label className="flex size-11 cursor-pointer items-center justify-center">
      <input
        type="checkbox"
        aria-label={label}
        checked={checked}
        onChange={onChange}
        className="size-4 accent-aib-fg dark:accent-aib-fg-inverse"
      />
    </label>
  )
}
