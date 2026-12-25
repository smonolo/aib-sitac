'use client'

import { useSyncExternalStore } from 'react'
import { useCopy, useLocale } from '@/components/LocaleProvider'
import { SegmentedControl } from '@/components/ui/segmented-control'
import { LOCALES, LOCALE_LABELS } from '@/lib/locale'
import {
  applyThemePreference,
  readThemePreference,
  subscribeThemePreference,
} from '@/lib/theme'

export function Preferences() {
  const c = useCopy()
  const { locale, setLocale } = useLocale()
  const theme = useSyncExternalStore(
    subscribeThemePreference,
    readThemePreference,
    () => 'system' as const
  )

  return (
    <>
      <SegmentedControl
        label={c.language}
        value={locale}
        options={LOCALES.map(value => ({
          value,
          label: LOCALE_LABELS[value],
          lang: value,
        }))}
        onChange={setLocale}
      />
      <SegmentedControl
        label={c.themeToggle}
        value={theme}
        options={[
          { value: 'system', label: c.themeSystem },
          { value: 'light', label: c.themeLight },
          { value: 'dark', label: c.themeDark },
        ]}
        onChange={applyThemePreference}
      />
    </>
  )
}
