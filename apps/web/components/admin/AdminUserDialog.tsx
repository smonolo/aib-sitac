'use client'

import { useEffect, useState } from 'react'
import { FULL_NAME_MAX_LENGTH, type AdminUser } from '@aib-sitac/core'
import { useCopy } from '@/components/LocaleProvider'
import { AppDialog } from '@/components/ui/app-dialog'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { userEditErrorMessage } from '@/lib/account-error'
import { updateAdminUser, type AdminUserChanges } from '@/lib/admin-api'
import { useSubmit } from '@/lib/use-submit'

type Props = {
  open: boolean
  user: AdminUser
  onClose: () => void
  onSaved: (changes: AdminUserChanges) => void
}

export function AdminUserDialog({ open, user, onClose, onSaved }: Props) {
  const c = useCopy()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')

  const currentName = user.fullName ?? ''
  const changes: AdminUserChanges = {}
  if (fullName.trim() !== currentName) changes.fullName = fullName.trim()
  if (email.trim() !== user.email) changes.email = email.trim()
  const isIncomplete = !email.trim() || (currentName !== '' && !fullName.trim())

  const { busy, error, onSubmit, reset } = useSubmit(async () => {
    await updateAdminUser(user.id, changes)
    onSaved(changes)
  }, userEditErrorMessage)

  useEffect(() => {
    if (!open) return
    setFullName(user.fullName ?? '')
    setEmail(user.email)
    reset()
  }, [user, open, reset])

  return (
    <AppDialog
      open={open}
      title={c.adminEditUserTitle}
      closeLabel={c.cancel}
      busy={busy}
      onClose={onClose}
      onSubmit={e => void onSubmit(e)}
    >
      <Field
        id="admin-user-name"
        label={c.settingsName}
        hint={c.adminEditNameHint}
        value={fullName}
        onChange={e => setFullName(e.target.value)}
        autoComplete="off"
        maxLength={FULL_NAME_MAX_LENGTH}
        required={currentName !== ''}
      />
      <Field
        id="admin-user-email"
        type="email"
        label={c.emailLabel}
        hint={user.isAdmin ? c.adminEditEmailLocked : c.adminEditEmailHint}
        value={email}
        onChange={e => setEmail(e.target.value)}
        autoComplete="off"
        maxLength={254}
        disabled={user.isAdmin}
        required
      />
      {error ? (
        <p className="aib-error" role="alert">
          {error}
        </p>
      ) : null}
      <Button
        type="submit"
        disabled={busy || isIncomplete || Object.keys(changes).length === 0}
      >
        {c.actorDialogSave}
      </Button>
    </AppDialog>
  )
}
