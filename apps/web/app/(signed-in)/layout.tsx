'use client'

import { useEffect, type ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { PageShell } from '@/components/layout/PageShell'
import { useSession } from '@/components/SessionProvider'
import { t } from '@/lib/i18n'
import { withNextPath } from '@/lib/next-path'

export default function SignedInLayout({ children }: { children: ReactNode }) {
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
        children
      ) : (
        <p className="text-[15px] text-aib-muted dark:text-aib-muted-dark">
          {c.loading}
        </p>
      )}
    </PageShell>
  )
}
