'use client'

import { AppIcon } from '@/components/icons/app-icon'
import { AppDialog } from '@/components/ui/app-dialog'
import { Button } from '@/components/ui/button'
import { useCopy } from '@/components/LocaleProvider'

type Props = {
  open: boolean
  busy?: boolean
  hasHistory: boolean
  onClose: () => void
  onExportGeoJson: () => void
  onExportPng: () => void
  onExportHistory: () => void
}

export function ExportDialog({
  open,
  busy = false,
  hasHistory,
  onClose,
  onExportGeoJson,
  onExportPng,
  onExportHistory,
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
        <Button
          type="button"
          variant="secondary"
          className="w-full gap-2.5"
          disabled={busy || !hasHistory}
          onClick={onExportHistory}
        >
          <AppIcon name="notes" size={18} />
          {c.exportHistory}
        </Button>
      </div>
    </AppDialog>
  )
}
