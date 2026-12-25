'use client'

import { useEffect, useState } from 'react'
import Link from 'next/link'
import { AboutDialog } from '@/components/AboutDialog'
import { ActorDialog } from '@/components/ActorDialog'
import { BrandTitle } from '@/components/BrandTitle'
import { AppIcon } from '@/components/icons/app-icon'
import { ThemeToggle } from '@/components/ThemeToggle'
import { useSession } from '@/components/SessionProvider'
import { Button, buttonVariants } from '@/components/ui/button'
import { t } from '@/lib/i18n'
import { readActor } from '@/lib/storage'
import { cn } from '@/lib/utils'

export function HomePanel() {
  const c = t()
  const { loading, account } = useSession()
  const [aboutOpen, setAboutOpen] = useState(false)
  const [actorOpen, setActorOpen] = useState(false)
  const [profileActor, setProfileActor] = useState('')

  useEffect(() => {
    setProfileActor(readActor())
  }, [])

  return (
    <header className="dark relative isolate grid shrink-0 grid-cols-[1fr_auto] items-center gap-x-3 gap-y-6 overflow-hidden bg-aib-canvas-inverse pt-[max(1rem,env(safe-area-inset-top))] pr-[max(1rem,env(safe-area-inset-right))] pb-6 pl-[max(1rem,env(safe-area-inset-left))] text-aib-fg-inverse md:grid-cols-1 md:grid-rows-[auto_1fr_auto] md:overflow-y-auto md:p-8 lg:p-10">
      <div
        className="pointer-events-none absolute inset-0 -z-1 bg-[url(/aib-assets/relief.svg)] bg-size-[auto_300%] bg-position-[78%_55%] bg-no-repeat opacity-40 md:top-24 md:mask-[linear-gradient(black_45%,transparent_85%)] md:bg-cover md:bg-position-[78%_0%] md:opacity-100"
        aria-hidden
      />
      <BrandTitle size="home" />
      <div className="col-span-2 flex flex-col gap-2.5 md:col-span-1 md:self-end">
        <h1 className="max-w-md text-[22px] leading-tight font-bold tracking-[-0.4px] text-balance md:text-[28px]">
          {c.tagline}
        </h1>
        <p className="max-w-md text-[13px] leading-snug font-semibold">
          {c.testNotice}
        </p>
      </div>
      <div className="col-start-2 row-start-1 flex min-w-0 items-center gap-0.5 md:col-start-1 md:row-start-3 md:-ml-2">
        <Button
          type="button"
          variant="ghost"
          size="xs"
          className="gap-1.5"
          aria-label={c.aboutOpen}
          onClick={() => setAboutOpen(true)}
        >
          <AppIcon name="help" size={14} />
          <span className="max-md:hidden">{c.aboutOpen}</span>
        </Button>
        <ThemeToggle />
        {account ? (
          <Link
            href="/account"
            className={cn(
              buttonVariants({ variant: 'ghost', size: 'xs' }),
              'min-w-0 shrink gap-1.5'
            )}
            aria-label={c.accountOpen}
          >
            <AppIcon name="user" size={14} />
            <span className="truncate max-md:hidden">
              {account.fullName ?? c.accountOpen}
            </span>
          </Link>
        ) : (
          <>
            <Button
              type="button"
              variant="ghost"
              size="xs"
              className="min-w-0 shrink gap-1.5"
              aria-label={c.actorDialogOpen}
              onClick={() => setActorOpen(true)}
            >
              <AppIcon name="user" size={14} />
              <span className="truncate max-md:hidden">
                {profileActor.trim() || c.actorDialogOpen}
              </span>
            </Button>
            {loading ? null : (
              <Link
                href="/login?next=/"
                className={cn(
                  buttonVariants({ variant: 'ghost', size: 'xs' }),
                  'max-md:hidden'
                )}
              >
                {c.signIn}
              </Link>
            )}
          </>
        )}
      </div>

      <AboutDialog open={aboutOpen} onClose={() => setAboutOpen(false)} />
      <ActorDialog
        open={actorOpen}
        onClose={() => setActorOpen(false)}
        onChange={setProfileActor}
      />
    </header>
  )
}
