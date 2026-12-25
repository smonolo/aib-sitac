'use client'

import { useEffect, useRef, useState } from 'react'
import type { SitacIncident } from '@aib-sitac/core'
import { AppDialog } from '@/components/ui/app-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { updateIncident } from '@/lib/api'
import { errorMessage } from '@/lib/error-message'
import { t } from '@/lib/i18n'
import { clearPassphrase, writePassphrase } from '@/lib/storage'

type Props = {
  open: boolean
  incident: SitacIncident
  passphrase: string | null
  onClose: () => void
  onIncidentChange?: (incident: SitacIncident) => void
  onPassphraseChanging?: (changing: boolean) => void
  onPassphraseChange?: (passphrase: string | null) => void
}

export function RoomSettingsDialog({
  open,
  incident,
  passphrase,
  onClose,
  onIncidentChange,
  onPassphraseChanging,
  onPassphraseChange,
}: Props) {
  const c = t()
  const titleRef = useRef<HTMLInputElement>(null)
  const [titleDraft, setTitleDraft] = useState(incident.title)
  const [passDraft, setPassDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [saved, setSaved] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (!open) return
    setTitleDraft(incident.title)
    setPassDraft('')
    setError(null)
    setSaved(false)
  }, [open, incident.title])

  const flashSaved = () => {
    setSaved(true)
    window.setTimeout(() => setSaved(false), 1500)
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
        passphrase
      )
      onIncidentChange?.(updated)
      flashSaved()
    } catch (err) {
      setError(errorMessage(err))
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
        passphrase
      )
      writePassphrase(incident.id, next)
      onPassphraseChange?.(next)
      onIncidentChange?.(updated)
      setPassDraft('')
      flashSaved()
    } catch (err) {
      setError(errorMessage(err))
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
        passphrase
      )
      clearPassphrase(incident.id)
      onPassphraseChange?.(null)
      onIncidentChange?.(updated)
      setPassDraft('')
      flashSaved()
    } catch (err) {
      setError(errorMessage(err))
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
            busy || !titleDraft.trim() || titleDraft.trim() === incident.title
          }
          onClick={() => void saveTitle()}
        >
          {c.roomTitleSave}
        </Button>
      </div>

      <div className="flex flex-col gap-2 border-t border-aib-border pt-4 dark:border-aib-border-dark">
        <Label htmlFor="room-pass">{c.roomPassLabel}</Label>
        <p className="text-[12px] leading-snug text-aib-muted dark:text-aib-muted-dark">
          {incident.hasPassphrase ? c.roomPassProtected : c.roomPassOpenHint}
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
