'use client'

import { useEffect, useState } from 'react'
import { GoogleMark } from '@/components/icons/GoogleMark'
import { useCopy } from '@/components/LocaleProvider'
import { Button } from '@/components/ui/button'
import { isGoogleEnabled, openGoogle } from '@/lib/account-api'
import { googleErrorMessage } from '@/lib/account-error'
import { rememberNextPath } from '@/lib/next-path'

export function GoogleSignIn({ nextPath }: { nextPath: string }) {
  const c = useCopy()
  const [enabled, setEnabled] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    isGoogleEnabled()
      .then(value => {
        if (!cancelled) setEnabled(value)
      })
      .catch(() => {})
    const onReturn = (event: PageTransitionEvent) => {
      if (event.persisted) setBusy(false)
    }
    window.addEventListener('pageshow', onReturn)
    return () => {
      cancelled = true
      window.removeEventListener('pageshow', onReturn)
    }
  }, [])

  if (!enabled) return null

  const open = async () => {
    setBusy(true)
    setError(null)
    rememberNextPath(nextPath)
    try {
      await openGoogle()
    } catch (err) {
      setError(googleErrorMessage(err))
      setBusy(false)
    }
  }

  return (
    <div className="flex flex-col gap-3">
      <p className="flex items-center gap-3 text-[0.8125rem] text-aib-muted before:h-px before:flex-1 before:bg-aib-border-strong after:h-px after:flex-1 after:bg-aib-border-strong dark:text-aib-muted-dark dark:before:bg-aib-border-dark dark:after:bg-aib-border-dark">
        {c.googleOr}
      </p>
      <Button
        type="button"
        variant="secondary"
        disabled={busy}
        onClick={() => void open()}
      >
        <GoogleMark />
        {c.googleContinue}
      </Button>
      {error ? (
        <p className="aib-error" role="alert">
          {error}
        </p>
      ) : null}
      <p className="text-[0.8125rem] leading-snug text-aib-muted dark:text-aib-muted-dark">
        {c.googleNameHint}
      </p>
    </div>
  )
}
