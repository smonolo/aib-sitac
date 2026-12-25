'use client'

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useState,
  type ReactNode,
} from 'react'
import { copyFor, type Copy } from '@/lib/i18n'
import { saveLocale, type Locale } from '@/lib/locale'

type LocaleSetting = {
  locale: Locale
  setLocale: (locale: Locale) => void
}

const LocaleContext = createContext<LocaleSetting>({
  locale: 'it',
  setLocale: () => {},
})

export function useLocale(): LocaleSetting {
  return useContext(LocaleContext)
}

export function useCopy(): Copy {
  return copyFor(useLocale().locale)
}

export function LocaleProvider({
  initialLocale,
  children,
}: {
  initialLocale: Locale
  children: ReactNode
}) {
  const [locale, setCurrentLocale] = useState(initialLocale)
  const setLocale = useCallback((next: Locale) => {
    saveLocale(next)
    setCurrentLocale(next)
  }, [])
  const setting = useMemo(() => ({ locale, setLocale }), [locale, setLocale])

  return <LocaleContext value={setting}>{children}</LocaleContext>
}
