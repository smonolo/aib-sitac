'use client'

import { useEffect, useState } from 'react'
import type { AdminIncident } from '@aib-sitac/core'
import { useCopy } from '@/components/LocaleProvider'
import { AppDialog } from '@/components/ui/app-dialog'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { roomEditErrorMessage } from '@/lib/account-error'
import { updateAdminIncident, type AdminIncidentChanges } from '@/lib/admin-api'
import { useSubmit } from '@/lib/use-submit'

type Props = {
  open: boolean
  incident: AdminIncident
  onClose: () => void
  onSaved: () => void
}

export function AdminIncidentDialog({
  open,
  incident,
  onClose,
  onSaved,
}: Props) {
  const c = useCopy()
  const [title, setTitle] = useState('')
  const [ownerEmail, setOwnerEmail] = useState('')
  const [passphrase, setPassphrase] = useState('')
  const [removePassphrase, setRemovePassphrase] = useState(false)

  const changes: AdminIncidentChanges = {}
  if (title.trim() !== incident.title) changes.title = title.trim()
  if (ownerEmail.trim() !== (incident.ownerEmail ?? '')) {
    changes.ownerEmail = ownerEmail.trim() || null
  }
  if (removePassphrase) changes.passphrase = null
  else if (passphrase.trim()) changes.passphrase = passphrase.trim()

  const { busy, error, onSubmit, reset } = useSubmit(async () => {
    await updateAdminIncident(incident.id, changes)
    onSaved()
  }, roomEditErrorMessage)

  useEffect(() => {
    if (!open) return
    setTitle(incident.title)
    setOwnerEmail(incident.ownerEmail ?? '')
    setPassphrase('')
    setRemovePassphrase(false)
    reset()
  }, [incident, open, reset])

  return (
    <AppDialog
      open={open}
      title={c.adminEditTitle}
      closeLabel={c.cancel}
      busy={busy}
      onClose={onClose}
      onSubmit={e => void onSubmit(e)}
    >
      <Field
        id="admin-room-title"
        label={c.roomTitleLabel}
        value={title}
        onChange={e => setTitle(e.target.value)}
        maxLength={200}
        required
      />
      <Field
        id="admin-room-owner"
        type="email"
        label={c.adminEditOwner}
        hint={c.adminEditOwnerHint}
        value={ownerEmail}
        onChange={e => setOwnerEmail(e.target.value)}
        autoComplete="off"
        maxLength={254}
      />
      <Field
        id="admin-room-password"
        type="password"
        label={c.newPasswordLabel}
        hint={c.adminEditPasswordHint}
        value={passphrase}
        onChange={e => setPassphrase(e.target.value)}
        autoComplete="new-password"
        minLength={4}
        maxLength={200}
        disabled={removePassphrase}
      />
      {incident.hasPassphrase ? (
        <label className="flex min-h-9 cursor-pointer items-center gap-2.5 text-[0.875rem] pointer-coarse:min-h-11">
          <input
            type="checkbox"
            checked={removePassphrase}
            onChange={e => setRemovePassphrase(e.target.checked)}
            className="size-4 accent-aib-fg dark:accent-aib-fg-inverse"
          />
          {c.adminEditPasswordRemove}
        </label>
      ) : null}
      {error ? (
        <p className="aib-error" role="alert">
          {error}
        </p>
      ) : null}
      <Button
        type="submit"
        disabled={busy || !title.trim() || Object.keys(changes).length === 0}
      >
        {c.actorDialogSave}
      </Button>
    </AppDialog>
  )
}
