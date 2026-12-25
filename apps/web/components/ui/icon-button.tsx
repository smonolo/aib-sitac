'use client'

import type { ComponentProps, ReactNode } from 'react'
import { cn } from '@/lib/utils'

type Props = ComponentProps<'button'> & {
  'aria-label': string
  children: ReactNode
}

export function IconButton({ className, children, ...props }: Props) {
  return (
    <button
      type="button"
      className={cn(
        'inline-flex size-9 shrink-0 cursor-pointer touch-manipulation items-center justify-center rounded-aib-sm text-aib-track-idle transition-colors hover:bg-aib-surface-muted hover:text-aib-fg disabled:pointer-events-none disabled:opacity-40 dark:text-aib-track-idle-dark dark:hover:bg-aib-surface-muted-dark dark:hover:text-aib-fg-inverse pointer-coarse:size-11',
        className
      )}
      {...props}
    >
      {children}
    </button>
  )
}
