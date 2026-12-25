'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSession } from '@/components/SessionProvider'
import { AppDialog } from '@/components/ui/app-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { t } from '@/lib/i18n'
import { withNextPath } from '@/lib/next-path'
import { clearActor, readActor, writeActor } from '@/lib/storage'

type Props = {
  open: boolean
  onClose: () => void
  onChange?: (name: string) => void
}

export function ActorDialog({ open, onClose, onChange }: Props) {
  const c = t()
  const pathname = usePathname()
  const { account } = useSession()
  const inputRef = useRef<HTMLInputElement>(null)
  const [draft, setDraft] = useState('')
  const [hasSaved, setHasSaved] = useState(false)

  useEffect(() => {
    if (!open) return
    const current = readActor()
    setDraft(current)
    setHasSaved(Boolean(current))
  }, [open])

  const save = (e: FormEvent) => {
    e.preventDefault()
    const next = draft.trim()
    writeActor(next)
    setHasSaved(Boolean(next))
    onChange?.(next)
    if (next) onClose()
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
      onSubmit={save}
    >
      <p className="text-[13px] leading-snug text-aib-muted dark:text-aib-muted-dark">
        {c.actorDialogHint}
      </p>

      <div className="flex flex-col gap-2">
        <Label htmlFor="actor-name">{c.actorLabel}</Label>
        <Input
          ref={inputRef}
          id="actor-name"
          value={draft}
          onChange={e => setDraft(e.target.value)}
          placeholder={c.actorPlaceholder}
          autoComplete="nickname"
        />
      </div>

      <div className="flex flex-col gap-2">
        <Button type="submit" className="w-full" disabled={!draft.trim()}>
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
      <p className="border-t border-aib-border pt-4 text-[13px] leading-snug dark:border-aib-border-dark">
        {account ? (
          <Link href="/account" className="aib-link">
            {c.accountOpen}
          </Link>
        ) : (
          <>
            <Link href={withNextPath('/login', pathname)} className="aib-link">
              {c.signIn}
            </Link>
            {' · '}
            <Link
              href={withNextPath('/register', pathname)}
              className="aib-link"
            >
              {c.signUp}
            </Link>
          </>
        )}
      </p>
    </AppDialog>
  )
}
