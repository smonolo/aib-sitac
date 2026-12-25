'use client'

import { AppDialog } from '@/components/ui/app-dialog'
import { Button } from '@/components/ui/button'
import { useCopy } from '@/components/LocaleProvider'

type Props = {
  open: boolean
  title: string
  body: string
  confirmLabel: string
  busy?: boolean
  error?: string | null
  onConfirm: () => void
  onCancel: () => void
}

export function ConfirmDialog({
  open,
  title,
  body,
  confirmLabel,
  busy = false,
  error = null,
  onConfirm,
  onCancel,
}: Props) {
  const c = useCopy()

  return (
    <AppDialog
      open={open}
      title={title}
      closeLabel={c.cancel}
      busy={busy}
      onClose={onCancel}
    >
      <p className="text-[0.8125rem] leading-snug text-aib-muted dark:text-aib-muted-dark">
        {body}
      </p>
      {error ? (
        <p className="aib-error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="flex gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="flex-1"
          disabled={busy}
          onClick={onCancel}
        >
          {c.cancel}
        </Button>
        <Button
          type="button"
          variant="destructive"
          size="sm"
          className="flex-1"
          disabled={busy}
          onClick={onConfirm}
        >
          {confirmLabel}
        </Button>
      </div>
    </AppDialog>
  )
}
