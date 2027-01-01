'use client'

import { useState, type ReactNode } from 'react'
import { ActorDialog } from '@/components/ActorDialog'
import { ChangePasswordDialog } from '@/components/account/ChangePasswordDialog'
import { DisconnectGoogleDialog } from '@/components/account/DisconnectGoogleDialog'
import { DeleteAccountDialog } from '@/components/account/DeleteAccountDialog'
import { PageHeading } from '@/components/layout/PageShell'
import { useCopy } from '@/components/LocaleProvider'
import { useSession } from '@/components/SessionProvider'
import { Button } from '@/components/ui/button'

type OpenDialog = 'name' | 'password' | 'google' | 'delete' | null

export default function SettingsPage() {
  const c = useCopy()
  const { account } = useSession()
  const [dialog, setDialog] = useState<OpenDialog>(null)
  const [passwordChanged, setPasswordChanged] = useState(false)
  const close = () => setDialog(null)
  if (!account) return null

  return (
    <div className="flex max-w-2xl flex-col gap-8">
      <PageHeading title={c.settingsTitle} />
      <section aria-labelledby="profile-title" className="flex flex-col gap-3">
        <h2
          id="profile-title"
          className="text-[1.0625rem] font-semibold tracking-[-0.02em]"
        >
          {c.settingsProfile}
        </h2>
        <dl className="divide-y divide-aib-border rounded-aib bg-aib-surface px-4 sm:px-5 dark:divide-aib-border-dark dark:bg-aib-surface-dark">
          <ProfileRow
            label={c.settingsName}
            value={account.fullName ?? '—'}
            hint={c.settingsNameHint}
            action={
              <Button
                variant="secondary"
                size="sm"
                aria-label={`${c.settingsEdit}: ${c.settingsName}`}
                onClick={() => setDialog('name')}
              >
                {c.settingsEdit}
              </Button>
            }
          />
          <ProfileRow label={c.emailLabel} value={account.email} />
          {account.hasPassword ? (
            <ProfileRow
              label={c.settingsPassword}
              value={
                <>
                  <span aria-hidden>••••••••••</span>
                  <span className="sr-only">{c.settingsPasswordSet}</span>
                </>
              }
              status={passwordChanged ? c.settingsPasswordChanged : ''}
              action={
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => {
                    setPasswordChanged(false)
                    setDialog('password')
                  }}
                >
                  {c.settingsPasswordSave}
                </Button>
              }
            />
          ) : (
            <ProfileRow
              label={c.settingsPassword}
              value={c.settingsPasswordNone}
              hint={c.settingsPasswordNoneHint}
            />
          )}
          {account.hasGoogle ? (
            <ProfileRow
              label={c.settingsGoogle}
              value={c.settingsGoogleOn}
              action={
                account.hasPassword ? (
                  <Button
                    variant="secondary"
                    size="sm"
                    onClick={() => setDialog('google')}
                  >
                    {c.settingsGoogleDisconnect}
                  </Button>
                ) : null
              }
            />
          ) : null}
        </dl>
      </section>
      <section
        aria-labelledby="delete-title"
        className="flex flex-col items-start gap-3"
      >
        <h2
          id="delete-title"
          className="text-[1.0625rem] font-semibold tracking-[-0.02em]"
        >
          {c.settingsDelete}
        </h2>
        <p className="text-[0.875rem] leading-normal text-aib-muted dark:text-aib-muted-dark">
          {c.settingsDeleteHint}
        </p>
        <Button variant="destructive" onClick={() => setDialog('delete')}>
          {c.settingsDelete}
        </Button>
      </section>
      <ActorDialog open={dialog === 'name'} onClose={close} />
      <ChangePasswordDialog
        open={dialog === 'password'}
        email={account.email}
        onClose={close}
        onChanged={() => setPasswordChanged(true)}
      />
      <DisconnectGoogleDialog open={dialog === 'google'} onClose={close} />
      <DeleteAccountDialog
        open={dialog === 'delete'}
        hasPassword={account.hasPassword}
        onClose={close}
      />
    </div>
  )
}

function ProfileRow({
  label,
  value,
  hint,
  status,
  action,
}: {
  label: string
  value: ReactNode
  hint?: string
  status?: string
  action?: ReactNode
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-x-6 gap-y-3 py-4">
      <div className="min-w-0 flex-1 basis-48">
        <dt className="text-[0.8125rem] text-aib-muted dark:text-aib-muted-dark">
          {label}
        </dt>
        <dd className="mt-0.5 text-[0.9375rem] font-semibold wrap-anywhere">
          {value}
        </dd>
        {hint ? (
          <dd className="mt-1 text-[0.8125rem] leading-snug text-aib-muted dark:text-aib-muted-dark">
            {hint}
          </dd>
        ) : null}
        {status === undefined ? null : (
          <dd
            role="status"
            className="mt-1 text-[0.8125rem] leading-snug empty:hidden"
          >
            {status}
          </dd>
        )}
      </div>
      {action ? <dd className="shrink-0">{action}</dd> : null}
    </div>
  )
}
