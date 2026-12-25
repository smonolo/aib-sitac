'use client'

import { useEffect, type ReactNode } from 'react'
import Link from 'next/link'
import { usePathname, useRouter } from 'next/navigation'
import { PageShell } from '@/components/layout/PageShell'
import { useSession } from '@/components/SessionProvider'
import { t } from '@/lib/i18n'
import { withNextPath } from '@/lib/next-path'
import { cn } from '@/lib/utils'

export default function AccountLayout({ children }: { children: ReactNode }) {
  const c = t()
  const router = useRouter()
  const pathname = usePathname()
  const { loading, account } = useSession()
  const signedOut = !loading && !account

  useEffect(() => {
    if (signedOut) router.replace(withNextPath('/login', pathname))
  }, [pathname, router, signedOut])

  return (
    <PageShell>
      {account ? (
        <>
          <nav aria-label={c.accountNav} className="mb-10 -ml-2.5 flex gap-1">
            {[
              { href: '/account', label: c.accountIncidents },
              { href: '/account/settings', label: c.settingsTitle },
            ].map(link => (
              <Link
                key={link.href}
                href={link.href}
                aria-current={pathname === link.href ? 'page' : undefined}
                className={cn(
                  'aib-tool-btn',
                  pathname === link.href
                    ? 'aib-tool-btn-active'
                    : 'aib-tool-btn-idle'
                )}
              >
                {link.label}
              </Link>
            ))}
          </nav>
          {children}
        </>
      ) : (
        <p className="text-[15px] text-aib-muted dark:text-aib-muted-dark">
          {c.loading}
        </p>
      )}
    </PageShell>
  )
}
