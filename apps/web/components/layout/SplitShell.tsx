'use client'

import type { ReactNode } from 'react'
import Image from 'next/image'
import Link from 'next/link'
import { BrandTitle } from '@/components/BrandTitle'
import { OpenAibLink } from '@/components/layout/OpenAibLink'
import { SiteLinks, SitePreferences } from '@/components/layout/SiteLinks'
import { MAIN_ID, SkipLink } from '@/components/layout/SkipLink'
import { useCopy } from '@/components/LocaleProvider'
import { buttonVariants } from '@/components/ui/button'
import { cn } from '@/lib/utils'

const EDGE_CLASS =
  'pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] md:px-[10%]'

export type SplitShellSwitch = { prompt: string; label: string; href: string }

type Props = {
  switchTo?: SplitShellSwitch
  children: ReactNode
}

export function SplitShell({ switchTo, children }: Props) {
  const c = useCopy()
  return (
    <div className="flex flex-1 flex-col bg-aib-surface md:flex-row dark:bg-aib-surface-dark">
      <SkipLink />
      <header className="dark relative isolate flex h-40 shrink-0 flex-col justify-between overflow-hidden bg-aib-canvas-inverse pt-[max(0.75rem,env(safe-area-inset-top))] pr-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] pl-[max(1rem,env(safe-area-inset-left))] text-aib-fg-inverse md:sticky md:top-0 md:h-dvh md:w-2/5 md:px-8 md:pt-[max(1.5rem,env(safe-area-inset-top))]">
        <Image
          src="/aib-assets/relief.svg"
          alt=""
          width={1640}
          height={800}
          preload
          className="pointer-events-none absolute top-6 left-[68%] -z-1 w-[44rem] max-w-none translate-x-[-71.3%] md:top-[18%] md:left-[58%] md:w-[90rem] md:mask-[linear-gradient(to_bottom,black_40%,transparent_80%)]"
        />
        <Link
          href="/"
          aria-label={c.homeAria}
          className="flex min-h-11 items-center self-start rounded-aib-sm"
        >
          <BrandTitle />
        </Link>
        <div className="flex max-w-md flex-col gap-2 max-md:hidden short:hidden">
          <OpenAibLink />
          <p className="text-[0.8125rem] leading-snug text-aib-muted-dark">
            {c.unofficial}
          </p>
        </div>
      </header>
      <div className="flex min-w-0 flex-1 flex-col">
        {switchTo ? (
          <div
            className={cn(
              EDGE_CLASS,
              'flex flex-wrap items-center justify-between gap-x-3 gap-y-1 pt-3 text-[0.875rem] text-aib-muted md:min-h-17 md:justify-end md:pt-6 dark:text-aib-muted-dark'
            )}
          >
            {switchTo.prompt}
            <Link
              href={switchTo.href}
              className={buttonVariants({ variant: 'secondary', size: 'sm' })}
            >
              {switchTo.label}
            </Link>
          </div>
        ) : null}
        <main
          id={MAIN_ID}
          tabIndex={-1}
          className={cn(
            EDGE_CLASS,
            'flex flex-1 flex-col justify-center py-8 outline-none md:py-10'
          )}
        >
          <div className="w-full md:max-w-md">{children}</div>
        </main>
        <footer
          className={cn(
            EDGE_CLASS,
            'flex flex-col gap-1 border-t border-aib-border pt-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] text-[0.8125rem] leading-snug dark:border-aib-border-dark'
          )}
        >
          <p className="font-semibold">{c.testNotice}</p>
          <p className="text-aib-muted md:not-short:hidden dark:text-aib-muted-dark">
            {c.unofficial}
          </p>
          <div className="flex flex-wrap items-center justify-between gap-x-6">
            <SiteLinks />
            <SitePreferences />
          </div>
        </footer>
      </div>
    </div>
  )
}
