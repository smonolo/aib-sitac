'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import type { SitacIncident } from '@aib-sitac/core'
import { ConfirmDialog } from '@/components/ConfirmDialog'
import { useSession } from '@/components/SessionProvider'
import { AppDialog } from '@/components/ui/app-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  claimIncident,
  deleteIncident,
  isPassphraseError,
  isSignInError,
  updateIncident,
} from '@/lib/api'
import { errorMessage } from '@/lib/error-message'
import { formatTemplate, t } from '@/lib/i18n'
import { withNextPath } from '@/lib/next-path'
import {
  clearOwnerKey,
  clearPassphrase,
  formatTs,
  readOwnerKey,
  writePassphrase,
} from '@/lib/storage'

type Props = {
  open: boolean
  incident: SitacIncident
  passphrase: string | null
  onClose: () => void
  onIncidentChange?: (incident: SitacIncident) => void
  onPassphraseChanging?: (changing: boolean) => void
  onPassphraseChange?: (passphrase: string | null) => void
  onDeleted?: () => void
}

export function RoomSettingsDialog({
  open,
  incident,
  passphrase,
  onClose,
  onIncidentChange,
  onPassphraseChanging,
  onPassphraseChange,
  onDeleted,
}: Props) {
  const c = t()
  const titleRef = useRef<HTMLInputElement>(null)
  const ownerKey = open ? readOwnerKey(incident.id) : null
  const canEdit = incident.hasOwner
    ? incident.isOwner
    : incident.hasPassphrase || ownerKey !== null
  const { account } = useSession()
  const [titleDraft, setTitleDraft] = useState(incident.title)
  const [passDraft, setPassDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [deleteOpen, setDeleteOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    setTitleDraft(incident.title)
    setPassDraft('')
    setError(null)
    setSaved(false)
    setDeleteOpen(false)
  }, [open, incident.title])

  const flashSaved = () => {
    setSaved(true)
    window.setTimeout(() => setSaved(false), 1500)
  }

  const failureMessage = (err: unknown) => {
    const lostSession = incident.hasOwner && isPassphraseError(err)
    return lostSession || isSignInError(err)
      ? c.errorSession
      : errorMessage(err)
  }

  const keepInAccount = async () => {
    if (!ownerKey) return
    setBusy(true)
    setError(null)
    try {
      onIncidentChange?.(await claimIncident(incident.id, ownerKey))
      clearOwnerKey(incident.id)
      flashSaved()
    } catch (err) {
      setError(failureMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const deleteRoom = async () => {
    setBusy(true)
    setError(null)
    try {
      await deleteIncident(incident.id)
      clearPassphrase(incident.id)
      onDeleted?.()
    } catch (err) {
      setError(failureMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const saveTitle = async () => {
    const next = titleDraft.trim()
    if (!next || next === incident.title) return
    setBusy(true)
    setError(null)
    try {
      const updated = await updateIncident(
        incident.id,
        { title: next },
        { passphrase, ownerKey }
      )
      onIncidentChange?.(updated)
      flashSaved()
    } catch (err) {
      setError(failureMessage(err))
    } finally {
      setBusy(false)
    }
  }

  const savePassphrase = async () => {
    const next = passDraft.trim()
    if (next.length < 4) {
      setError(c.roomPassTooShort)
      return
    }
    setBusy(true)
    onPassphraseChanging?.(true)
    setError(null)
    try {
      const updated = await updateIncident(
        incident.id,
        { passphrase: next },
        { passphrase, ownerKey }
      )
      writePassphrase(incident.id, next)
      onPassphraseChange?.(next)
      onIncidentChange?.(updated)
      setPassDraft('')
      flashSaved()
    } catch (err) {
      setError(failureMessage(err))
    } finally {
      setBusy(false)
      onPassphraseChanging?.(false)
    }
  }

  const removePassphrase = async () => {
    setBusy(true)
    onPassphraseChanging?.(true)
    setError(null)
    try {
      const updated = await updateIncident(
        incident.id,
        { passphrase: null },
        { passphrase, ownerKey }
      )
      clearPassphrase(incident.id)
      onPassphraseChange?.(null)
      onIncidentChange?.(updated)
      setPassDraft('')
      flashSaved()
    } catch (err) {
      setError(failureMessage(err))
    } finally {
      setBusy(false)
      onPassphraseChanging?.(false)
    }
  }

  return (
    <AppDialog
      open={open}
      title={c.roomSettings}
      closeLabel={c.settingsClose}
      initialFocus={titleRef}
      onClose={onClose}
    >
      {canEdit ? (
        <>
          <div className="flex flex-col gap-2">
            <Label htmlFor="room-title">{c.roomTitleLabel}</Label>
            <Input
              ref={titleRef}
              id="room-title"
              value={titleDraft}
              onChange={e => setTitleDraft(e.target.value)}
              disabled={busy}
            />
            <Button
              type="button"
              size="sm"
              disabled={
                busy ||
                !titleDraft.trim() ||
                titleDraft.trim() === incident.title
              }
              onClick={() => void saveTitle()}
            >
              {c.roomTitleSave}
            </Button>
          </div>

          <div className="flex flex-col gap-2 border-t border-aib-border pt-4 dark:border-aib-border-dark">
            <Label htmlFor="room-pass">{c.roomPassLabel}</Label>
            <p className="text-[12px] leading-snug text-aib-muted dark:text-aib-muted-dark">
              {incident.hasPassphrase
                ? c.roomPassProtected
                : c.roomPassOpenHint}
            </p>
            <Input
              id="room-pass"
              type="password"
              value={passDraft}
              onChange={e => setPassDraft(e.target.value)}
              placeholder={c.roomPassPlaceholder}
              disabled={busy}
              autoComplete="new-password"
            />
            <div className="flex gap-1.5">
              <Button
                type="button"
                size="sm"
                className="flex-1"
                disabled={busy || passDraft.trim().length < 4}
                onClick={() => void savePassphrase()}
              >
                {c.roomPassSet}
              </Button>
              {incident.hasPassphrase ? (
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  className="flex-1"
                  disabled={busy}
                  onClick={() => void removePassphrase()}
                >
                  {c.roomPassRemove}
                </Button>
              ) : null}
            </div>
          </div>
        </>
      ) : (
        <p className="text-[13px] leading-normal text-aib-muted dark:text-aib-muted-dark">
          {incident.hasOwner ? c.roomAccountOnly : c.roomOwnerOnly}
        </p>
      )}

      {incident.expiresAt || (!incident.hasOwner && ownerKey) ? (
        <div className="flex flex-col gap-2 border-t border-aib-border pt-4 dark:border-aib-border-dark">
          {incident.expiresAt ? (
            <p className="text-[13px] leading-snug text-aib-muted dark:text-aib-muted-dark">
              {formatTemplate(c.roomExpiresHint, {
                date: formatTs(incident.expiresAt),
              })}
            </p>
          ) : null}
          {!ownerKey ? null : account ? (
            <Button
              type="button"
              variant="secondary"
              size="sm"
              disabled={busy}
              onClick={() => void keepInAccount()}
            >
              {c.roomKeep}
            </Button>
          ) : (
            <Link
              href={withNextPath('/login', `/i/${incident.id}`)}
              className="aib-link text-[13px]"
            >
              {c.roomKeepSignIn}
            </Link>
          )}
        </div>
      ) : null}

      {incident.isOwner ? (
        <div className="border-t border-aib-border pt-4 dark:border-aib-border-dark">
          <Button
            type="button"
            variant="destructive"
            size="sm"
            className="w-full"
            disabled={busy}
            onClick={() => setDeleteOpen(true)}
          >
            {c.roomDelete}
          </Button>
          <ConfirmDialog
            open={deleteOpen}
            title={c.roomDelete}
            body={formatTemplate(c.roomDeleteBody, { name: incident.title })}
            confirmLabel={c.deleteFeature}
            busy={busy}
            error={error}
            onConfirm={() => void deleteRoom()}
            onCancel={() => setDeleteOpen(false)}
          />
        </div>
      ) : null}

      {saved ? (
        <p className="text-[13px] text-aib-muted dark:text-aib-muted-dark">
          {c.roomSaved}
        </p>
      ) : null}
      {error ? (
        <p className="aib-error" role="alert">
          {error}
        </p>
      ) : null}
    </AppDialog>
  )
}
