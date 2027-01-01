'use client'

import { useEffect, useState } from 'react'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { useCopy } from '@/components/LocaleProvider'
import { useSession } from '@/components/SessionProvider'
import { disconnectGoogle } from '@/lib/account-api'
import { accountErrorMessage } from '@/lib/account-error'

type Props = { open: boolean; onClose: () => void }

export function DisconnectGoogleDialog({ open, onClose }: Props) {
  const c = useCopy()
  const { setAccount } = useSession()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (open) setError(null)
  }, [open])

  const disconnect = async () => {
    setBusy(true)
    setError(null)
    try {
      setAccount(await disconnectGoogle())
      onClose()
    } catch (err) {
      setError(accountErrorMessage(err))
    } finally {
      setBusy(false)
    }
  }

  return (
    <ConfirmDialog
      open={open}
      title={c.settingsGoogleDisconnectTitle}
      body={c.settingsGoogleDisconnectBody}
      confirmLabel={c.settingsGoogleDisconnect}
      busy={busy}
      error={error}
      onConfirm={() => void disconnect()}
      onCancel={onClose}
    />
  )
}
