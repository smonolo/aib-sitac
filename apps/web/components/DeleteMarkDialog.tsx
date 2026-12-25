'use client'

import { ConfirmDialog } from '@/components/ConfirmDialog'
import { useCopy } from '@/components/LocaleProvider'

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
  const c = useCopy()

  return (
    <ConfirmDialog
      open={open}
      title={c.deleteMarkTitle}
      body={
        markLabel
          ? c.deleteMarkBodyNamed.replace('{name}', markLabel)
          : c.deleteMarkBody
      }
      confirmLabel={c.deleteMarkConfirm}
      onConfirm={onConfirm}
      onCancel={onCancel}
    />
  )
}
