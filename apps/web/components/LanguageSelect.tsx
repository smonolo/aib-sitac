'use client'

import { AppIcon } from '@/components/icons/app-icon'
import { useCopy, useLocale } from '@/components/LocaleProvider'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { LOCALES, LOCALE_LABELS } from '@/lib/locale'

export function LanguageSelect({ compact = false }: { compact?: boolean }) {
  const c = useCopy()
  const { locale, setLocale } = useLocale()
  const label = `${c.language}: ${LOCALE_LABELS[locale]}`

  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={label} title={label}>
        {compact ? null : <AppIcon name="globe" size={18} strokeWidth={1.75} />}
        {compact ? locale.toUpperCase() : LOCALE_LABELS[locale]}
      </DropdownMenuTrigger>
      <DropdownMenuContent aria-label={c.language}>
        <DropdownMenuRadioGroup value={locale} onValueChange={setLocale}>
          {LOCALES.map(value => (
            <DropdownMenuRadioItem key={value} value={value} lang={value}>
              {LOCALE_LABELS[value]}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
