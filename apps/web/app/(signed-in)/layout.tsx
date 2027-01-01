'use client'

import { useEffect, type ReactNode } from 'react'
import { usePathname, useRouter } from 'next/navigation'
import { DocumentTitle } from '@/components/DocumentTitle'
import { PageHeading, PageShell } from '@/components/layout/PageShell'
import { useSession } from '@/components/SessionProvider'
import { useCopy } from '@/components/LocaleProvider'
import { withNextPath } from '@/lib/next-path'

export default function SignedInLayout({ children }: { children: ReactNode }) {
  const c = useCopy()
  const router = useRouter()
  const pathname = usePathname()
  const { loading, account } = useSession()
  const signedOut = !loading && !account

  useEffect(() => {
    if (signedOut) router.replace(withNextPath('/login', pathname))
  }, [pathname, router, signedOut])

  return (
    <PageShell>
      {account?.isBanned ? (
        <PageHeading title={c.accountBannedTitle} lead={c.errorBanned} />
      ) : account ? (
        children
      ) : (
        <>
          <DocumentTitle title={c.loading} />
          <p className="text-[0.9375rem] text-aib-muted dark:text-aib-muted-dark">
            {c.loading}
          </p>
        </>
      )}
    </PageShell>
  )
}
