'use client'

import { useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { DEFAULT_CENTER } from '@aib-sitac/core'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { useSession } from '@/components/SessionProvider'
import {
  createIncident,
  isSignInError,
  isTooManyRequestsError,
} from '@/lib/api'
import { errorMessage } from '@/lib/error-message'
import { useCopy } from '@/components/LocaleProvider'
import { writePassphrase } from '@/lib/storage'

export function CreateIncidentForm() {
  const c = useCopy()
  const router = useRouter()
  const { setAccount } = useSession()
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
        title: title.trim(),
        centerLng,
        centerLat,
        passphrase: nextPassphrase || null,
      })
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
    <form
      onSubmit={e => void onCreate(e)}
      className="mt-6 flex max-w-sm flex-col gap-4"
    >
      <Field
        id="title"
        label={c.titleLabel}
        value={title}
        onChange={e => setTitle(e.target.value)}
        placeholder={c.titlePlaceholder}
        maxLength={200}
        required
      />
      <Field
        id="passphrase"
        type="password"
        label={c.passphraseLabel}
        hint={c.createHint}
        value={passphrase}
        onChange={e => setPassphrase(e.target.value)}
        autoComplete="new-password"
      />
      {error ? (
        <p className="aib-error" role="alert">
          {error}
        </p>
      ) : null}
      <Button
        type="submit"
        className="sm:self-start"
        disabled={busy || !title.trim()}
      >
        {busy ? c.loading : c.createCta}
      </Button>
    </form>
  )
}
