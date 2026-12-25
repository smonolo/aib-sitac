'use client'

import { useRef, type FormEvent } from 'react'
import { AppDialog } from '@/components/ui/app-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { t } from '@/lib/i18n'

type Props = {
  open: boolean
  value: string
  confirmLabel: string
  error?: string | null
  onChange: (value: string) => void
  onConfirm: () => void
  onCancel: () => void
}

export function TextMarkDialog({
  open,
  value,
  confirmLabel,
  error = null,
  onChange,
  onConfirm,
  onCancel,
}: Props) {
  const c = t()
  const inputRef = useRef<HTMLInputElement>(null)

  const submit = (e: FormEvent) => {
    e.preventDefault()
    if (!value.trim()) return
    onConfirm()
  }

  return (
    <AppDialog
      open={open}
      title={c.textDialogTitle}
      closeLabel={c.textDialogCancel}
      initialFocus={inputRef}
      onClose={onCancel}
      onSubmit={submit}
    >
      <Input
        ref={inputRef}
        id="text-mark-input"
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={c.textDialogPlaceholder}
        autoComplete="off"
        aria-label={c.textDialogTitle}
      />
      {error ? (
        <p className="aib-error" role="alert">
          {error}
        </p>
      ) : null}
      <div className="flex gap-2">
        <Button
          type="button"
          variant="secondary"
          size="sm"
          className="flex-1"
          onClick={onCancel}
        >
          {c.textDialogCancel}
        </Button>
        <Button
          type="submit"
          size="sm"
          className="flex-1"
          disabled={!value.trim()}
        >
          {confirmLabel}
        </Button>
      </div>
    </AppDialog>
  )
}
