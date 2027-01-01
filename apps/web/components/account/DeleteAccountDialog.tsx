'use client'

import { useEffect, useState } from 'react'
import { ACCOUNT_PASSWORD_MAX_LENGTH } from '@aib-sitac/core'
import { useCopy } from '@/components/LocaleProvider'
import { AppDialog } from '@/components/ui/app-dialog'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { deleteAccount, leaveAccount } from '@/lib/account-api'
import {
  emailCheckErrorMessage,
  passwordCheckErrorMessage,
} from '@/lib/account-error'
import { useSubmit } from '@/lib/use-submit'

type Props = {
  open: boolean
  hasPassword: boolean
  onClose: () => void
}

export function DeleteAccountDialog({ open, hasPassword, onClose }: Props) {
  const c = useCopy()
  const [proof, setProof] = useState('')
  const { busy, error, onSubmit, reset } = useSubmit(
    async () => {
      await deleteAccount(hasPassword ? { password: proof } : { email: proof })
      leaveAccount()
    },
    hasPassword ? passwordCheckErrorMessage : emailCheckErrorMessage
  )

  useEffect(() => {
    if (!open) return
    setProof('')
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
        id="delete-proof"
        type={hasPassword ? 'password' : 'email'}
        label={hasPassword ? c.settingsDeletePassword : c.settingsDeleteEmail}
        value={proof}
        onChange={e => setProof(e.target.value)}
        autoComplete={hasPassword ? 'current-password' : 'off'}
        maxLength={hasPassword ? ACCOUNT_PASSWORD_MAX_LENGTH : 254}
        required
      />
      {error ? (
        <p className="aib-error" role="alert">
          {error}
        </p>
      ) : null}
      <Button type="submit" variant="destructive" disabled={busy || !proof}>
        {c.settingsDeleteConfirm}
      </Button>
    </AppDialog>
  )
}
