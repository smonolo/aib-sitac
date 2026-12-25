'use client'

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import type { Account } from '@aib-sitac/core'
import { getAccount } from '@/lib/account-api'

type Session = {
  loading: boolean
  account: Account | null
  setAccount: (account: Account | null) => void
}

const SessionContext = createContext<Session>({
  loading: false,
  account: null,
  setAccount: () => {},
})

export function useSession(): Session {
  return useContext(SessionContext)
}

export function SessionProvider({ children }: { children: ReactNode }) {
  const [loading, setLoading] = useState(true)
  const [account, setCurrentAccount] = useState<Account | null>(null)

  useEffect(() => {
    let cancelled = false
    getAccount()
      .then(current => {
        if (!cancelled) setCurrentAccount(current)
      })
      .catch(() => {})
      .finally(() => {
        if (!cancelled) setLoading(false)
      })
    return () => {
      cancelled = true
    }
  }, [])

  const setAccount = useCallback((next: Account | null) => {
    setCurrentAccount(next)
    setLoading(false)
  }, [])

  const session = useMemo(
    () => ({ loading, account, setAccount }),
    [loading, account, setAccount]
  )

  return <SessionContext value={session}>{children}</SessionContext>
}
