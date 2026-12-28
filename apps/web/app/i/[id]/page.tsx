'use client'

import { useCallback, useEffect, useState } from 'react'
import dynamic from 'next/dynamic'
import { useParams } from 'next/navigation'
import type { SitacIncident } from '@aib-sitac/core'
import { DocumentTitle } from '@/components/DocumentTitle'
import { MessagePage } from '@/components/MessagePage'
import { getIncident, getIncidentGate, isNotFoundError } from '@/lib/api'
import { roomErrorMessage } from '@/lib/error-message'
import { documentCopy } from '@/lib/i18n'
import { useCopy } from '@/components/LocaleProvider'
import {
  classifyUnlockError,
  lockedIncidentStub,
  resolveRoomGate,
  unlockErrorMessage,
} from '@/lib/room-access'
import { clearPassphrase, readPassphrase, writePassphrase } from '@/lib/storage'

function LoadingMap() {
  return useCopy().loading
}

const SitacMap = dynamic(
  () => import('@/components/SitacMap').then(m => m.SitacMap),
  {
    ssr: false,
    loading: () => (
      <div className="grid min-h-0 flex-1 place-items-center text-[0.8125rem] text-aib-muted dark:text-aib-muted-dark">
        <LoadingMap />
      </div>
    ),
  }
)

export default function IncidentPage() {
  const params = useParams<{ id: string }>()
  const id = params.id
  const c = useCopy()
  const [passphrase, setPassphrase] = useState<string | null>(null)
  const [incident, setIncident] = useState<SitacIncident | null>(null)
  const [locked, setLocked] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [missing, setMissing] = useState(false)
  const [loadAttempt, setLoadAttempt] = useState(0)
  const [loading, setLoading] = useState(true)
  const [unlockBusy, setUnlockBusy] = useState(false)
  const [unlockError, setUnlockError] = useState<string | null>(null)

  const enterLocked = useCallback(() => {
    clearPassphrase(id)
    setPassphrase(null)
    setIncident(lockedIncidentStub(id, documentCopy().roomLockedTitle))
    setLocked(true)
    setUnlockError(null)
    setError(null)
  }, [id])

  useEffect(() => {
    let cancelled = false
    async function load() {
      setLoading(true)
      setMissing(false)
      setError(null)
      setUnlockError(null)
      try {
        const gate = await getIncidentGate(id)
        if (cancelled) return
        const result = await resolveRoomGate({
          hasPassphrase: gate.hasPassphrase,
          storedPassphrase: readPassphrase(id),
          loadIncident: pass => getIncident(id, pass),
        })
        if (cancelled) return
        if (result.status === 'locked') {
          enterLocked()
          return
        }
        if (result.status === 'error') {
          setIncident(null)
          setLocked(false)
          setError(result.message)
          return
        }
        setIncident(result.incident)
        setPassphrase(result.passphrase)
        setLocked(false)
      } catch (err) {
        if (cancelled) return
        setIncident(null)
        setLocked(false)
        setMissing(isNotFoundError(err))
        setError(roomErrorMessage(err))
      } finally {
        if (!cancelled) setLoading(false)
      }
    }
    void load()
    return () => {
      cancelled = true
    }
  }, [enterLocked, id, loadAttempt])

  const handleUnlock = async (pass: string) => {
    setUnlockBusy(true)
    setUnlockError(null)
    try {
      const data = await getIncident(id, pass)
      writePassphrase(id, pass)
      setPassphrase(pass)
      setIncident(data)
      setLocked(false)
    } catch (err) {
      setUnlockError(
        unlockErrorMessage(classifyUnlockError(err), {
          passphraseWrong: c.passphraseWrong,
        })
      )
    } finally {
      setUnlockBusy(false)
    }
  }

  if (loading) {
    return (
      <div className="grid min-h-0 flex-1 place-items-center text-[0.9375rem] text-aib-muted dark:text-aib-muted-dark">
        <DocumentTitle title={c.roomInfo} />
        {c.loading}
      </div>
    )
  }

  if (missing) {
    return <MessagePage title={c.roomNotFoundTitle} body={c.roomNotFoundBody} />
  }

  if (error || !incident) {
    return (
      <MessagePage
        title={c.roomErrorTitle}
        body={error ?? c.errorGeneric}
        onRetry={() => setLoadAttempt(attempt => attempt + 1)}
      />
    )
  }

  return (
    <>
      <DocumentTitle title={incident.title} />
      <SitacMap
        incident={incident}
        passphrase={passphrase}
        locked={locked}
        unlockBusy={unlockBusy}
        unlockError={unlockError}
        onUnlock={pass => void handleUnlock(pass)}
        onIncidentChange={setIncident}
        onPassphraseChange={setPassphrase}
        onAccessDenied={enterLocked}
        onRoomGone={() => setMissing(true)}
      />
    </>
  )
}
