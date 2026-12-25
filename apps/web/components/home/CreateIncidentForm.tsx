'use client'

import { useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { DEFAULT_CENTER } from '@aib-sitac/core'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { useSession } from '@/components/SessionProvider'
import {
  createIncident,
  isSignInError,
  isTooManyRequestsError,
} from '@/lib/api'
import { errorMessage } from '@/lib/error-message'
import { t } from '@/lib/i18n'
import { readActor, writeOwnerKey, writePassphrase } from '@/lib/storage'

export function CreateIncidentForm() {
  const c = t()
  const router = useRouter()
  const { loading, account, setAccount } = useSession()
  const [title, setTitle] = useState('')
  const [passphrase, setPassphrase] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const onCreate = async (e: FormEvent) => {
    e.preventDefault()
    const nextPassphrase = passphrase.trim()
    if (nextPassphrase && nextPassphrase.length < 4) {
      setError(c.roomPassTooShort)
      return
    }
    setBusy(true)
    setError(null)
    try {
      let centerLng = DEFAULT_CENTER.lng
      let centerLat = DEFAULT_CENTER.lat
      if (navigator.geolocation) {
        try {
          const pos = await new Promise<GeolocationPosition>(
            (resolve, reject) => {
              navigator.geolocation.getCurrentPosition(resolve, reject, {
                timeout: 2500,
                maximumAge: 60_000,
              })
            }
          )
          centerLng = pos.coords.longitude
          centerLat = pos.coords.latitude
        } catch {}
      }
      const incident = await createIncident({
        title: title.trim() || 'Intervento',
        centerLng,
        centerLat,
        passphrase: nextPassphrase || null,
        createdBy: readActor().trim() || account?.fullName || null,
        withAccount: account !== null,
      })
      if (incident.ownerKey) writeOwnerKey(incident.id, incident.ownerKey)
      if (nextPassphrase) writePassphrase(incident.id, nextPassphrase)
      router.push(`/i/${incident.id}`)
    } catch (err) {
      if (isSignInError(err)) {
        setAccount(null)
        setError(c.errorSession)
      } else {
        setError(
          isTooManyRequestsError(err) ? c.createTooMany : errorMessage(err)
        )
      }
      setBusy(false)
    }
  }

  return (
    <section className="flex flex-col gap-4" aria-labelledby="create-title">
      <h2 id="create-title" className="text-[20px] font-bold tracking-[-0.4px]">
        {c.createTitle}
      </h2>
      <form onSubmit={e => void onCreate(e)} className="flex flex-col gap-4">
        <div className="grid gap-4 lg:grid-cols-2">
          <div className="flex flex-col gap-2">
            <Label htmlFor="title">{c.titleLabel}</Label>
            <Input
              id="title"
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder={c.titlePlaceholder}
              maxLength={200}
            />
          </div>
          <div className="flex flex-col gap-2">
            <Label htmlFor="passphrase">{c.passphraseLabel}</Label>
            <Input
              id="passphrase"
              type="password"
              value={passphrase}
              onChange={e => setPassphrase(e.target.value)}
              autoComplete="new-password"
              aria-describedby="create-hint"
            />
          </div>
        </div>
        <div className="flex flex-col gap-1.5 text-[13px] leading-snug text-aib-muted dark:text-aib-muted-dark">
          <p id="create-hint">{c.createHint}</p>
          {loading ? null : account ? (
            <p>{c.createPermanent}</p>
          ) : (
            <p>
              {c.createTemporary}{' '}
              <Link href="/login?next=/" className="aib-link">
                {c.createTemporarySignIn}
              </Link>
              .
            </p>
          )}
        </div>
        {error ? (
          <p className="aib-error" role="alert">
            {error}
          </p>
        ) : null}
        <Button type="submit" className="w-full" disabled={busy}>
          {busy ? c.loading : c.createCta}
        </Button>
      </form>
    </section>
  )
}
