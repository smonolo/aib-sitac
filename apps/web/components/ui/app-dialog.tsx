'use client'

import type { FormEvent, ReactNode, RefObject } from 'react'
import { Dialog } from '@base-ui/react/dialog'
import { AppIcon } from '@/components/icons/app-icon'
import { IconButton } from '@/components/ui/icon-button'

type Props = {
  open: boolean
  title: string
  icon?: ReactNode
  subtitle?: string
  closeLabel?: string
  busy?: boolean
  initialFocus?: RefObject<HTMLElement | null>
  onClose?: () => void
  onSubmit?: (e: FormEvent) => void
  children: ReactNode
}

export function AppDialog({
  open,
  title,
  icon,
  subtitle,
  closeLabel,
  busy = false,
  initialFocus,
  onClose,
  onSubmit,
  children,
}: Props) {
  return (
    <Dialog.Root
      open={open}
      onOpenChange={next => {
        if (!next && !busy) onClose?.()
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="aib-dialog-backdrop" />
        <Dialog.Viewport
          className="aib-dialog-viewport"
          data-slot="dialog-viewport"
        >
          <Dialog.Popup
            className="aib-dialog-panel"
            initialFocus={initialFocus}
            render={onSubmit ? <form onSubmit={onSubmit} /> : undefined}
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex min-w-0 flex-1 items-center gap-2.5">
                {icon}
                <div className="min-w-0 flex-1">
                  <Dialog.Title className="aib-dialog-title">
                    {title}
                  </Dialog.Title>
                  {subtitle ? (
                    <p className="text-[0.8125rem] leading-tight text-aib-muted dark:text-aib-muted-dark">
                      {subtitle}
                    </p>
                  ) : null}
                </div>
              </div>
              {onClose ? (
                <IconButton
                  aria-label={closeLabel ?? title}
                  disabled={busy}
                  onClick={onClose}
                >
                  <AppIcon name="close" size={20} />
                </IconButton>
              ) : null}
            </div>
            {children}
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  )
}
