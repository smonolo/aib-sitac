'use client'

import { useEffect, useState } from 'react'
import { ACCOUNT_PASSWORD_MAX_LENGTH } from '@aib-sitac/core'
import { useCopy } from '@/components/LocaleProvider'
import { AppDialog } from '@/components/ui/app-dialog'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { deleteAccount, leaveAccount } from '@/lib/account-api'
import { passwordCheckErrorMessage } from '@/lib/account-error'
import { useSubmit } from '@/lib/use-submit'

type Props = {
  open: boolean
  onClose: () => void
}

export function DeleteAccountDialog({ open, onClose }: Props) {
  const c = useCopy()
  const [password, setPassword] = useState('')
  const { busy, error, onSubmit, reset } = useSubmit(async () => {
    await deleteAccount(password)
    leaveAccount()
  }, passwordCheckErrorMessage)

  useEffect(() => {
    if (!open) return
    setPassword('')
    reset()
  }, [open, reset])

  return (
    <AppDialog
      open={open}
      title={c.settingsDelete}
      closeLabel={c.cancel}
      busy={busy}
      onClose={onClose}
      onSubmit={e => void onSubmit(e)}
    >
      <p className="text-[0.8125rem] leading-snug text-aib-muted dark:text-aib-muted-dark">
        {c.settingsDeleteHint}
      </p>
      <Field
        id="delete-password"
        type="password"
        label={c.settingsDeletePassword}
        value={password}
        onChange={e => setPassword(e.target.value)}
        autoComplete="current-password"
        maxLength={ACCOUNT_PASSWORD_MAX_LENGTH}
        required
      />
      {error ? (
        <p className="aib-error" role="alert">
          {error}
        </p>
      ) : null}
      <Button type="submit" variant="destructive" disabled={busy || !password}>
        {c.settingsDeleteConfirm}
      </Button>
    </AppDialog>
  )
}
