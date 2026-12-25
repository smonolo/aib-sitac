'use client'

import { AppDialog } from '@/components/ui/app-dialog'
import { Button } from '@/components/ui/button'
import { t } from '@/lib/i18n'

type Props = {
  open: boolean
  markLabel?: string
  onConfirm: () => void
  onCancel: () => void
}

export function DeleteMarkDialog({
  open,
  markLabel,
  onConfirm,
  onCancel,
}: Props) {
  const c = t()

  return (
    <AppDialog
      open={open}
      title={c.deleteMarkTitle}
      closeLabel={c.deleteMarkCancel}
      onClose={onCancel}
    >
      <p className="text-[13px] leading-snug text-aib-muted dark:text-aib-muted-dark">
        {markLabel
          ? c.deleteMarkBodyNamed.replace('{name}', markLabel)
          : c.deleteMarkBody}
      </p>

      <div className="flex gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="flex-1"
          onClick={onCancel}
        >
          {c.deleteMarkCancel}
        </Button>
        <Button
          type="button"
          variant="destructive"
          size="sm"
          className="flex-1"
          onClick={onConfirm}
        >
          {c.deleteMarkConfirm}
        </Button>
      </div>
    </AppDialog>
  )
}
