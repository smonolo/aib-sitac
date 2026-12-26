'use client'

import { useEffect, useState } from 'react'
import {
  ACCOUNT_PASSWORD_MAX_LENGTH,
  ACCOUNT_PASSWORD_MIN_LENGTH,
} from '@aib-sitac/core'
import { useCopy } from '@/components/LocaleProvider'
import { AppDialog } from '@/components/ui/app-dialog'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { changePassword } from '@/lib/account-api'
import { passwordCheckErrorMessage } from '@/lib/account-error'
import { useSubmit } from '@/lib/use-submit'

type Props = {
  open: boolean
  email: string
  onClose: () => void
  onChanged: () => void
}

export function ChangePasswordDialog({
  open,
  email,
  onClose,
  onChanged,
}: Props) {
  const c = useCopy()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const { busy, error, onSubmit, reset } = useSubmit(async () => {
    await changePassword(current, next)
    onChanged()
    onClose()
  }, passwordCheckErrorMessage)

  useEffect(() => {
    if (!open) return
    setCurrent('')
    setNext('')
    reset()
  }, [open, reset])

  return (
    <AppDialog
      open={open}
      title={c.settingsPasswordSave}
      closeLabel={c.cancel}
      busy={busy}
      onClose={onClose}
      onSubmit={e => void onSubmit(e)}
    >
      <p className="text-[0.8125rem] leading-snug text-aib-muted dark:text-aib-muted-dark">
        {c.settingsPasswordHint}
      </p>
      <input
        type="email"
        autoComplete="username"
        value={email}
        readOnly
        hidden
      />
      <Field
        id="current-password"
        type="password"
        label={c.settingsCurrentPassword}
        value={current}
        onChange={e => setCurrent(e.target.value)}
        autoComplete="current-password"
        maxLength={ACCOUNT_PASSWORD_MAX_LENGTH}
        required
      />
      <Field
        id="new-password"
        type="password"
        label={c.newPasswordLabel}
        hint={c.accountPasswordHint}
        value={next}
        onChange={e => setNext(e.target.value)}
        autoComplete="new-password"
        minLength={ACCOUNT_PASSWORD_MIN_LENGTH}
        maxLength={ACCOUNT_PASSWORD_MAX_LENGTH}
        required
      />
      {error ? (
        <p className="aib-error" role="alert">
          {error}
        </p>
      ) : null}
      <Button type="submit" disabled={busy || !current || !next}>
        {c.settingsPasswordSave}
      </Button>
    </AppDialog>
  )
}
