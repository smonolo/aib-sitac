'use client'

import { AppIcon } from '@/components/icons/app-icon'
import { AppDialog } from '@/components/ui/app-dialog'
import { Button } from '@/components/ui/button'
import { useCopy } from '@/components/LocaleProvider'

type Props = {
  open: boolean
  busy?: boolean
  onClose: () => void
  onExportGeoJson: () => void
  onExportPng: () => void
}

export function ExportDialog({
  open,
  busy = false,
  onClose,
  onExportGeoJson,
  onExportPng,
}: Props) {
  const c = useCopy()

  return (
    <AppDialog
      open={open}
      title={c.exportTitle}
      closeLabel={c.exportClose}
      busy={busy}
      onClose={onClose}
    >
      <div className="flex flex-col gap-2">
        <Button
          type="button"
          variant="secondary"
          className="w-full gap-2.5"
          disabled={busy}
          onClick={onExportGeoJson}
        >
          <AppIcon name="braces" size={18} />
          {c.exportGeoJson}
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="w-full gap-2.5"
          disabled={busy}
          onClick={onExportPng}
        >
          <AppIcon name="gallery" size={18} />
          {c.exportPng}
        </Button>
      </div>
    </AppDialog>
  )
}
