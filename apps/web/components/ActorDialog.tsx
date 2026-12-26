'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { FULL_NAME_MAX_LENGTH } from '@aib-sitac/core'
import { useSession } from '@/components/SessionProvider'
import { AppDialog } from '@/components/ui/app-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { renameAccount } from '@/lib/account-api'
import { accountErrorMessage } from '@/lib/account-error'
import { useCopy } from '@/components/LocaleProvider'
import { withNextPath } from '@/lib/next-path'
import { clearActor, readActor, writeActor } from '@/lib/storage'

type Props = {
  open: boolean
  onClose: () => void
  onChange?: (name: string) => void
}

export function ActorDialog({ open, onClose, onChange }: Props) {
  const c = useCopy()
  const pathname = usePathname()
  const { account, setAccount } = useSession()
  const inputRef = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [hasSaved, setHasSaved] = useState(false)

  useEffect(() => {
    if (!open) return
    const current = account ? (account.fullName ?? '') : readActor()
    setError(null)
    setDraft(current)
    setHasSaved(!account && Boolean(current))
  }, [account, open])

  const save = async (e: FormEvent) => {
    e.preventDefault()
    const next = draft.trim()
    if (!next) return
    if (account) {
      setBusy(true)
      setError(null)
      try {
        setAccount(await renameAccount(next))
      } catch (err) {
        setError(accountErrorMessage(err))
        return
      } finally {
        setBusy(false)
      }
    } else {
      writeActor(next)
    }
    onChange?.(next)
    onClose()
  }

  const clearName = () => {
    clearActor()
    setDraft('')
    setHasSaved(false)
    onChange?.('')
  }

  return (
    <AppDialog
      open={open}
      title={c.actorDialogTitle}
      closeLabel={c.textDialogCancel}
      initialFocus={inputRef}
      onClose={onClose}
      busy={busy}
      onSubmit={e => void save(e)}
    >
      <p className="text-[0.8125rem] leading-snug text-aib-muted dark:text-aib-muted-dark">
        {account ? c.settingsNameHint : c.actorDialogHint}
      </p>

      <div className="flex flex-col gap-2">
        <Label htmlFor="actor-name">
          {account ? c.settingsName : c.actorLabel}
        </Label>
        <Input
          ref={inputRef}
          id="actor-name"
          value={draft}
          onChange={e => setDraft(e.target.value)}
          placeholder={account ? undefined : c.actorPlaceholder}
          autoComplete="name"
          maxLength={FULL_NAME_MAX_LENGTH}
        />
      </div>
      {error ? (
        <p className="aib-error" role="alert">
          {error}
        </p>
      ) : null}

      <div className="flex flex-col gap-2">
        <Button
          type="submit"
          className="w-full"
          disabled={busy || !draft.trim()}
        >
          {c.actorDialogSave}
        </Button>
        {hasSaved ? (
          <Button
            type="button"
            variant="secondary"
            className="w-full"
            onClick={clearName}
          >
            {c.actorDialogClear}
          </Button>
        ) : null}
      </div>
      {account ? null : (
        <p className="border-t border-aib-border pt-4 text-[0.8125rem] leading-snug text-aib-muted dark:border-aib-border-dark dark:text-aib-muted-dark">
          {c.actorHasAccount}{' '}
          <Link href={withNextPath('/login', pathname)} className="aib-link">
            {c.signIn}
          </Link>
        </p>
      )}
    </AppDialog>
  )
}
