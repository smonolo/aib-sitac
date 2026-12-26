'use client'

import { useState } from 'react'
import Link from 'next/link'
import type { Account } from '@aib-sitac/core'
import { AppIcon } from '@/components/icons/app-icon'
import { useCopy } from '@/components/LocaleProvider'
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuLinkItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu'
import { leaveAccount, signOut } from '@/lib/account-api'
import { accountErrorMessage } from '@/lib/account-error'

export function AccountMenu({ account }: { account: Account }) {
  const c = useCopy()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const name = account.fullName ?? account.email

  const leave = async () => {
    setBusy(true)
    setError(null)
    try {
      await signOut()
      leaveAccount()
    } catch (err) {
      setError(accountErrorMessage(err))
      setBusy(false)
    }
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger
        aria-label={`${name}. ${c.accountMenu}`}
        title={name}
        className="shrink"
      >
        <AppIcon name="user" size={18} strokeWidth={1.75} />
        <span className="max-w-40 min-w-0 truncate sm:max-w-60">{name}</span>
      </DropdownMenuTrigger>
      <DropdownMenuContent aria-label={c.accountMenu} className="min-w-52">
        <DropdownMenuGroup>
          <DropdownMenuLabel className="wrap-anywhere">
            {account.fullName ? (
              <span className="block font-semibold text-aib-fg dark:text-aib-fg-inverse">
                {account.fullName}
              </span>
            ) : null}
            {account.email}
          </DropdownMenuLabel>
          <DropdownMenuSeparator />
          <DropdownMenuLinkItem render={<Link href="/account/settings" />}>
            <AppIcon name="settings" size={16} strokeWidth={1.75} />
            {c.settingsTitle}
          </DropdownMenuLinkItem>
          <DropdownMenuItem
            closeOnClick={false}
            disabled={busy}
            onClick={() => void leave()}
          >
            <AppIcon name="signOut" size={16} strokeWidth={1.75} />
            {c.signOut}
          </DropdownMenuItem>
        </DropdownMenuGroup>
        {error ? (
          <p className="aib-error m-2.5" role="alert">
            {error}
          </p>
        ) : null}
      </DropdownMenuContent>
    </DropdownMenu>
  )
}
