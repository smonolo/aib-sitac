'use client'

import { useEffect, useRef, useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { AuthForm } from '@/components/account/AuthForm'
import { PageHeading } from '@/components/layout/PageShell'
import { SplitShell } from '@/components/layout/SplitShell'
import { useCopy } from '@/components/LocaleProvider'
import { useSession } from '@/components/SessionProvider'
import { connectGoogle, finishGoogle } from '@/lib/account-api'
import {
  googleConnectErrorMessage,
  googleErrorMessage,
} from '@/lib/account-error'
import { formatTemplate } from '@/lib/i18n'
import { ACCOUNT_PATH, takeNextPath, withNextPath } from '@/lib/next-path'

export function GooglePage() {
  const c = useCopy()
  const router = useRouter()
  const { setAccount } = useSession()
  const started = useRef(false)
  const [nextPath, setNextPath] = useState(ACCOUNT_PATH)
  const [email, setEmail] = useState<string | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    if (started.current) return
    started.current = true
    const next = takeNextPath()
    setNextPath(next)
    const params = new URLSearchParams(window.location.search)
    const code = params.get('code')
    const state = params.get('state')
    window.history.replaceState(null, '', window.location.pathname)
    if (!code || !state) {
      setError(c.errorGoogle)
      return
    }
    finishGoogle(code, state)
      .then(result => {
        if (result.account) {
          setAccount(result.account)
          router.replace(next)
        } else {
          setEmail(result.email)
        }
      })
      .catch((err: unknown) => setError(googleErrorMessage(err)))
  }, [c.errorGoogle, router, setAccount])

  const back = (
    <Link href={withNextPath('/login', nextPath)} className="aib-link">
      {c.googleBack}
    </Link>
  )

  if (email) {
    return (
      <AuthForm
        title={c.googleConnectTitle}
        lead={formatTemplate(c.googleConnectLead, { email })}
        submitLabel={c.googleConnectSubmit}
        nextPath={nextPath}
        replacesSession
        submit={({ password }) => connectGoogle(password)}
        toErrorMessage={googleConnectErrorMessage}
      >
        <p>{back}</p>
      </AuthForm>
    )
  }

  return (
    <SplitShell>
      <PageHeading title={c.googleTitle} lead={error ? undefined : c.loading} />
      {error ? (
        <div className="mt-6 flex flex-col gap-4 text-[0.875rem]">
          <p className="aib-error" role="alert">
            {error}
          </p>
          <p>{back}</p>
        </div>
      ) : null}
    </SplitShell>
  )
}
