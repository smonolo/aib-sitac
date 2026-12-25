'use client'

import { useCopy } from '@/components/LocaleProvider'
import { Preferences } from '@/components/Preferences'
import { AppDialog } from '@/components/ui/app-dialog'

type Props = {
  open: boolean
  onClose: () => void
}

export function PreferencesDialog({ open, onClose }: Props) {
  const c = useCopy()
  return (
    <AppDialog
      open={open}
      title={c.preferences}
      closeLabel={c.settingsClose}
      onClose={onClose}
    >
      <Preferences />
    </AppDialog>
  )
}
