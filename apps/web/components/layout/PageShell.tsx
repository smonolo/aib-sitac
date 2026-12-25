'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { BrandTitle } from '@/components/BrandTitle'
import { AppIcon } from '@/components/icons/app-icon'
import { Ridge } from '@/components/layout/Ridge'
import { useSession } from '@/components/SessionProvider'
import { ThemeToggle } from '@/components/ThemeToggle'
import { buttonVariants } from '@/components/ui/button'
import { t } from '@/lib/i18n'
import { MARKETING_URLS } from '@/lib/marketing'
import { withNextPath } from '@/lib/next-path'
import { cn } from '@/lib/utils'

const SHELL_CLASS =
  'mx-auto w-full max-w-5xl pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))] sm:pl-[max(1.5rem,env(safe-area-inset-left))]'

const AUTH_PATHS = ['/login', '/register', '/password']

export function PageShell({ children }: { children: ReactNode }) {
  const c = t()
  const pathname = usePathname() ?? ''
  const { loading, account } = useSession()

  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-y-auto">
      <div className="relative isolate flex min-h-full shrink-0 flex-col overflow-x-clip">
        <div
          className="pointer-events-none absolute inset-x-0 top-0 -z-1 h-[44rem] bg-aib-border-strong/70 mask-[linear-gradient(to_bottom,black_20%,transparent),url(/aib-assets/contours.svg)] mask-intersect mask-cover mask-center mask-no-repeat dark:bg-aib-surface-muted-dark"
          aria-hidden
        />
        <header className="border-b border-aib-border-strong bg-aib-canvas pt-[env(safe-area-inset-top)] dark:border-aib-border-dark dark:bg-aib-canvas-inverse">
          <div
            className={cn(
              SHELL_CLASS,
              'flex min-h-14 items-center justify-between gap-3 sm:min-h-16'
            )}
          >
            <div className="flex min-w-0 items-center gap-6">
              <Link
                href="/"
                className="flex min-h-11 items-center transition-opacity hover:opacity-70"
                aria-label={c.homeAria}
              >
                <BrandTitle size="sidebar" />
              </Link>
              <MainNav className="hidden md:flex" />
            </div>
            <div className="flex min-w-0 items-center gap-1">
              <ThemeToggle />
              {account ? (
                <Link
                  href="/account/settings"
                  aria-current={
                    pathname === '/account/settings' ? 'page' : undefined
                  }
                  className={cn(
                    buttonVariants({ variant: 'ghost', size: 'xs' }),
                    'min-w-0 shrink gap-1.5 text-[13px]',
                    pathname === '/account/settings' &&
                      'text-aib-fg dark:text-aib-fg-inverse'
                  )}
                >
                  <AppIcon name="user" size={14} />
                  <span className="max-w-28 truncate sm:max-w-40">
                    {account.fullName ?? c.settingsTitle}
                  </span>
                </Link>
              ) : loading || AUTH_PATHS.includes(pathname) ? null : (
                <Link
                  href={withNextPath('/login', pathname)}
                  className={buttonVariants({
                    variant: 'secondary',
                    size: 'sm',
                  })}
                >
                  {c.signIn}
                </Link>
              )}
            </div>
          </div>
          {account ? (
            <div className={cn(SHELL_CLASS, 'pb-2 md:hidden')}>
              <MainNav className="-ml-2.5 flex" />
            </div>
          ) : null}
        </header>
        <main
          className={cn(SHELL_CLASS, 'flex-1 pt-12 pb-32 sm:pt-16 sm:pb-52')}
        >
          {children}
        </main>
        <footer className="dark relative isolate bg-aib-canvas-inverse pb-[env(safe-area-inset-bottom)] text-aib-fg-inverse">
          <Ridge />
          <div
            className={cn(
              SHELL_CLASS,
              'flex flex-col gap-4 py-8 md:flex-row md:items-end md:justify-between md:gap-10'
            )}
          >
            <div className="flex max-w-xl flex-col gap-1.5 text-[13px] leading-snug">
              <p className="font-semibold">{c.testNotice}</p>
              <p className="text-aib-muted-dark">{c.unofficial}</p>
            </div>
            <nav aria-label={c.aboutTitle} className="-mx-2.5 flex flex-wrap">
              {[
                { href: MARKETING_URLS.guide, label: c.guide },
                { href: MARKETING_URLS.privacy, label: c.privacy },
                { href: MARKETING_URLS.terms, label: c.terms },
              ].map(link => (
                <a
                  key={link.href}
                  href={link.href}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="aib-quiet-btn inline-flex items-center"
                >
                  {link.label}
                </a>
              ))}
            </nav>
          </div>
        </footer>
      </div>
    </div>
  )
}

function MainNav({ className }: { className: string }) {
  const c = t()
  const pathname = usePathname()
  const { account } = useSession()
  const links = [
    { href: '/', label: c.incidentsTitle },
    ...(account ? [{ href: '/account', label: c.accountIncidents }] : []),
  ]
  return (
    <nav aria-label={c.mainNav} className={cn('gap-1', className)}>
      {links.map(link => (
        <Link
          key={link.href}
          href={link.href}
          aria-current={pathname === link.href ? 'page' : undefined}
          className={cn(
            'aib-tool-btn hover:opacity-70',
            pathname === link.href
              ? 'text-aib-fg underline decoration-2 underline-offset-8 dark:text-aib-fg-inverse'
              : 'text-aib-muted dark:text-aib-muted-dark'
          )}
        >
          {link.label}
        </Link>
      ))}
    </nav>
  )
}

export function PageHeading({ title, lead }: { title: string; lead?: string }) {
  return (
    <div className="max-w-2xl">
      <h1 className="text-[clamp(2.375rem,6vw,3.5rem)] leading-[1.04] font-bold tracking-[-0.04em] text-balance">
        {title}
      </h1>
      {lead ? (
        <p className="mt-5 text-[1rem] leading-normal text-aib-muted sm:text-[1.125rem] dark:text-aib-muted-dark">
          {lead}
        </p>
      ) : null}
    </div>
  )
}
