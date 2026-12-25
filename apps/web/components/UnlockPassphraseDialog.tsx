'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { Dialog } from '@base-ui/react/dialog'
import { AppDialog } from '@/components/ui/app-dialog'
import { Button } from '@/components/ui/button'
import { PasswordInput } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useCopy } from '@/components/LocaleProvider'

type Props = {
  open: boolean
  busy?: boolean
  error?: string | null
  onSubmit: (passphrase: string) => void
}

export function UnlockPassphraseDialog({
  open,
  busy = false,
  error = null,
  onSubmit,
}: Props) {
  const c = useCopy()
  const inputRef = useRef<HTMLInputElement>(null)
  const router = useRouter()
  const [draft, setDraft] = useState('')

  useEffect(() => {
    if (!open) setDraft('')
  }, [open])

  const submit = (e: FormEvent) => {
    e.preventDefault()
    const next = draft.trim()
    if (!next || busy) return
    onSubmit(next)
  }

  return (
    <AppDialog
      open={open}
      title={c.passphraseRequired}
      initialFocus={inputRef}
      onSubmit={submit}
    >
      <Dialog.Description className="text-[0.8125rem] leading-snug text-aib-muted dark:text-aib-muted-dark">
        {c.passphraseUnlockHint}
      </Dialog.Description>
      <div className="flex flex-col gap-2">
        <Label htmlFor="unlock-pass">{c.passphraseUnlockLabel}</Label>
        <PasswordInput
          ref={inputRef}
          id="unlock-pass"
          value={draft}
          onChange={e => setDraft(e.target.value)}
          autoComplete="current-password"
          disabled={busy}
        />
        {error ? (
          <p className="aib-error" role="alert">
            {error}
          </p>
        ) : null}
      </div>
      <div className="flex flex-col gap-2">
        <Button
          type="submit"
          className="w-full"
          disabled={busy || !draft.trim()}
        >
          {busy ? c.loading : c.unlock}
        </Button>
        <Button
          type="button"
          variant="secondary"
          className="w-full"
          disabled={busy}
          onClick={() => router.push('/')}
        >
          {c.unlockBackHome}
        </Button>
      </div>
    </AppDialog>
  )
}
