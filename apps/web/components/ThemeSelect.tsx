'use client'

import { useSyncExternalStore } from 'react'
import { AppIcon } from '@/components/icons/app-icon'
import { useCopy } from '@/components/LocaleProvider'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import {
  applyThemePreference,
  readThemePreference,
  subscribeThemePreference,
} from '@/lib/theme'

const THEME_ICONS = { system: 'devices', light: 'sun', dark: 'moon' } as const

export function ThemeSelect() {
  const c = useCopy()
  const theme = useSyncExternalStore(
    subscribeThemePreference,
    readThemePreference,
    () => 'system' as const
  )
  const options = [
    { value: 'system', label: c.themeSystem },
    { value: 'light', label: c.themeLight },
    { value: 'dark', label: c.themeDark },
  ] as const
  const current = options.find(option => option.value === theme) ?? options[0]
  const label = `${c.themeToggle}: ${current.label}`

  return (
    <DropdownMenu>
      <DropdownMenuTrigger aria-label={label} title={label}>
        <AppIcon name={THEME_ICONS[theme]} size={18} strokeWidth={1.75} />
      </DropdownMenuTrigger>
      <DropdownMenuContent aria-label={c.themeToggle}>
        <DropdownMenuRadioGroup
          value={theme}
          onValueChange={applyThemePreference}
        >
          {options.map(({ value, label }) => (
            <DropdownMenuRadioItem key={value} value={value}>
              <AppIcon name={THEME_ICONS[value]} size={16} strokeWidth={1.75} />
              {label}
            </DropdownMenuRadioItem>
          ))}
        </DropdownMenuRadioGroup>
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
