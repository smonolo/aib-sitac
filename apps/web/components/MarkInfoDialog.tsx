'use client'

import type { ReactNode } from 'react'
import type { SymbolId } from '@aib-sitac/core'
import { MarkIcon, markIconSize } from '@/components/MarkIcon'
import { AppDialog } from '@/components/ui/app-dialog'
import { useCopy } from '@/components/LocaleProvider'

type Props = {
  open: boolean
  title: string
  kindLabel?: string
  symbolId?: SymbolId
  icon?: ReactNode
  purpose: string
  howTo: string
  onClose: () => void
}

export function MarkInfoDialog({
  open,
  title,
  kindLabel,
  symbolId,
  icon,
  purpose,
  howTo,
  onClose,
}: Props) {
  const c = useCopy()

  return (
    <AppDialog
      open={open}
      title={title}
      subtitle={kindLabel}
      icon={
        symbolId ? (
          <MarkIcon symbolId={symbolId} size={markIconSize.dialog} />
        ) : (
          icon
        )
      }
      closeLabel={c.markInfoClose}
      onClose={onClose}
    >
      <div className="flex flex-col gap-4">
        <section>
          <h3 className="text-[0.8125rem] leading-snug font-semibold text-aib-fg dark:text-aib-fg-inverse">
            {c.markInfoPurpose}
          </h3>
          <p className="text-[0.8125rem] leading-snug text-aib-muted dark:text-aib-muted-dark">
            {purpose}
          </p>
        </section>
        <section>
          <h3 className="text-[0.8125rem] leading-snug font-semibold text-aib-fg dark:text-aib-fg-inverse">
            {c.markInfoHow}
          </h3>
          <p className="text-[0.8125rem] leading-snug text-aib-muted dark:text-aib-muted-dark">
            {howTo}
          </p>
        </section>
      </div>
    </AppDialog>
  )
}
