import type { ReactNode } from 'react'

export function CardPage({ children }: { children: ReactNode }) {
  return (
    <main className="relative isolate flex min-h-0 flex-1 overflow-y-auto bg-aib-canvas px-[max(1rem,env(safe-area-inset-left))] pt-[max(1rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-[max(1rem,env(safe-area-inset-bottom))] text-aib-fg dark:bg-aib-canvas-inverse dark:text-aib-fg-inverse">
      <div
        className="pointer-events-none fixed inset-0 -z-1 bg-aib-border-strong/60 mask-[url(/aib-assets/contours.svg)] mask-cover mask-center mask-no-repeat dark:bg-aib-surface-muted-dark"
        aria-hidden
      />
      <div className="m-auto flex w-full max-w-md flex-col gap-6 rounded-aib bg-aib-surface p-5 shadow-lg sm:p-8 dark:bg-aib-surface-dark">
        {children}
      </div>
    </main>
  )
}
