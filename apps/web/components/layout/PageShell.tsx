'use client'

import type { ReactNode } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { AccountMenu } from '@/components/account/AccountMenu'
import { BrandTitle } from '@/components/BrandTitle'
import { DocumentTitle } from '@/components/DocumentTitle'
import { AppIcon } from '@/components/icons/app-icon'
import { Ridge } from '@/components/layout/Ridge'
import { LanguageSelect } from '@/components/LanguageSelect'
import { useCopy, useLocale } from '@/components/LocaleProvider'
import { ThemeSelect } from '@/components/ThemeSelect'
import { useSession } from '@/components/SessionProvider'
import { marketingUrls } from '@/lib/marketing'
import { withNextPath } from '@/lib/next-path'
import { cn } from '@/lib/utils'

const SHELL_CLASS =
  'mx-auto w-full max-w-5xl pr-[max(1rem,env(safe-area-inset-right))] pl-[max(1rem,env(safe-area-inset-left))] sm:pr-[max(1.5rem,env(safe-area-inset-right))] sm:pl-[max(1.5rem,env(safe-area-inset-left))]'

const MAIN_ID = 'contenuto-principale'
const AUTH_PATHS = ['/login', '/register', '/password']

export function PageShell({ children }: { children: ReactNode }) {
  const c = useCopy()
  const pathname = usePathname() ?? ''
  const { loading, account } = useSession()

  return (
    <div className="relative isolate flex flex-1 flex-col overflow-x-clip">
      <a
        href={`#${MAIN_ID}`}
        className="sr-only z-50 rounded-aib-sm bg-aib-fg px-3 py-3 text-[0.875rem] font-semibold text-aib-fg-inverse focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:px-3 focus:py-3"
      >
        {c.skipToContent}
      </a>
      <div
        className="pointer-events-none absolute inset-x-0 top-0 -z-1 h-96 bg-aib-border-strong/60 mask-[linear-gradient(to_bottom,black_20%,transparent),url(/aib-assets/contours.svg)] mask-intersect mask-cover mask-center mask-no-repeat dark:bg-aib-surface-muted-dark"
        aria-hidden
      />
      <header className="border-b border-aib-border-strong bg-aib-canvas pt-[env(safe-area-inset-top)] dark:border-aib-border-dark dark:bg-aib-canvas-inverse">
        <div
          className={cn(SHELL_CLASS, 'flex h-13 items-center gap-2 sm:h-14')}
        >
          <Link
            href="/"
            className="flex min-h-11 shrink-0 items-center rounded-aib-sm"
            aria-label={c.homeAria}
          >
            <BrandTitle />
          </Link>
          <MainNav className="ml-3 hidden shrink-0 md:flex" />
          <div className="-mr-1.5 ml-auto flex min-w-0 items-center sm:-mr-2.5">
            {account ? (
              <AccountMenu account={account} />
            ) : loading || AUTH_PATHS.includes(pathname) ? null : (
              <HeaderLink href={withNextPath('/login', pathname)} current>
                <AppIcon
                  name="user"
                  size={18}
                  strokeWidth={1.75}
                  className="hidden sm:block"
                />
                {c.signIn}
              </HeaderLink>
            )}
          </div>
        </div>
        {account ? (
          <div className={cn(SHELL_CLASS, 'pb-1 md:hidden')}>
            <MainNav className="-ml-2.5 flex flex-wrap" />
          </div>
        ) : null}
      </header>
      <main
        id={MAIN_ID}
        tabIndex={-1}
        className={cn(
          SHELL_CLASS,
          'flex-1 pt-8 pb-24 outline-none sm:pt-10 sm:pb-36'
        )}
      >
        {children}
      </main>
      <PageFooter />
    </div>
  )
}

function PageFooter() {
  const c = useCopy()
  const urls = marketingUrls(useLocale().locale)
  const links = [
    { href: urls.guide, label: c.guide },
    { href: urls.privacy, label: c.privacy },
    { href: urls.terms, label: c.terms },
    { href: urls.brand, label: 'OpenAIB' },
  ]

  return (
    <footer className="dark relative isolate bg-aib-canvas-inverse pb-[env(safe-area-inset-bottom)] text-aib-fg-inverse">
      <Ridge />
      <div
        className={cn(
          SHELL_CLASS,
          'flex flex-col gap-6 py-8 md:flex-row md:items-start md:justify-between md:gap-10'
        )}
      >
        <div className="flex max-w-md flex-col gap-3">
          <div className="flex flex-col gap-1.5 text-[0.8125rem] leading-snug">
            <p className="font-semibold">{c.testNotice}</p>
            <p className="text-aib-muted-dark">{c.unofficial}</p>
          </div>
          <nav
            aria-label={c.aboutTitle}
            className="-mx-2.5 flex flex-wrap items-center"
          >
            {links.map(link => (
              <a
                key={link.href}
                href={link.href}
                target="_blank"
                rel="noopener noreferrer"
                aria-label={`${link.label} (${c.opensInNewTab})`}
                className="aib-quiet-btn"
              >
                {link.label}
              </a>
            ))}
          </nav>
        </div>
        <div
          role="group"
          aria-label={c.preferences}
          className="-mx-1.5 flex shrink-0 items-center sm:-mx-2.5"
        >
          <LanguageSelect />
          <ThemeSelect />
        </div>
      </div>
    </footer>
  )
}

function HeaderLink({
  href,
  current,
  children,
}: {
  href: string
  current: boolean
  children: ReactNode
}) {
  const pathname = usePathname()
  return (
    <Link
      href={href}
      aria-current={pathname === href ? 'page' : undefined}
      className={cn(
        'inline-flex min-h-9 min-w-0 touch-manipulation items-center gap-1.5 rounded-aib-sm px-2.5 text-[0.875rem] font-semibold whitespace-nowrap transition-colors hover:text-aib-fg dark:hover:text-aib-fg-inverse pointer-coarse:min-h-11',
        current
          ? 'text-aib-fg dark:text-aib-fg-inverse'
          : 'text-aib-muted dark:text-aib-muted-dark'
      )}
    >
      {children}
    </Link>
  )
}

function MainNav({ className }: { className: string }) {
  const c = useCopy()
  const pathname = usePathname()
  const { account } = useSession()
  const links = [
    { href: '/', label: c.incidentsTitle },
    ...(account ? [{ href: '/account', label: c.accountIncidents }] : []),
    ...(account?.isAdmin ? [{ href: '/admin', label: c.adminIsAdmin }] : []),
  ]
  return (
    <nav aria-label={c.mainNav} className={className}>
      {links.map(link => (
        <HeaderLink
          key={link.href}
          href={link.href}
          current={pathname === link.href}
        >
          {link.label}
        </HeaderLink>
      ))}
    </nav>
  )
}

export function PageHeading({ title, lead }: { title: string; lead?: string }) {
  return (
    <div className="max-w-2xl">
      <DocumentTitle title={title} />
      <h1 className="text-[1.625rem] leading-tight font-bold tracking-[-0.02em] text-balance sm:text-[1.75rem]">
        {title}
      </h1>
      {lead ? (
        <p className="mt-2 text-[0.9375rem] leading-normal text-aib-muted dark:text-aib-muted-dark">
          {lead}
        </p>
      ) : null}
    </div>
  )
}
