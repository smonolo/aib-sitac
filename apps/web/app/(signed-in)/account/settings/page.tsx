'use client'

import { useState } from 'react'
import {
  ACCOUNT_PASSWORD_MAX_LENGTH,
  ACCOUNT_PASSWORD_MIN_LENGTH,
  FULL_NAME_MAX_LENGTH,
} from '@aib-sitac/core'
import { SettingsSection } from '@/components/account/SettingsSection'
import { PageHeading } from '@/components/layout/PageShell'
import { useSession } from '@/components/SessionProvider'
import { AppDialog } from '@/components/ui/app-dialog'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import {
  changePassword,
  deleteAccount,
  renameAccount,
  signOut,
} from '@/lib/account-api'
import {
  accountErrorMessage,
  passwordCheckErrorMessage,
} from '@/lib/account-error'
import { formatTemplate } from '@/lib/i18n'
import { useCopy } from '@/components/LocaleProvider'
import { useSubmit } from '@/lib/use-submit'

function leaveAccount() {
  window.location.replace('/')
}

export default function SettingsPage() {
  const c = useCopy()
  return (
    <div className="flex flex-col gap-6">
      <PageHeading title={c.settingsTitle} />
      <div>
        <NameSection />
        <PasswordSection />
        <SessionSection />
        <DeleteSection />
      </div>
    </div>
  )
}

function NameSection() {
  const c = useCopy()
  const { account, setAccount } = useSession()
  const savedName = account?.fullName ?? ''
  const [fullName, setFullName] = useState(savedName)
  const form = useSubmit(async () => {
    const updated = await renameAccount(fullName.trim())
    setAccount(updated)
    setFullName(updated.fullName ?? '')
  }, accountErrorMessage)
  const changed = fullName.trim() !== savedName

  return (
    <SettingsSection
      title={c.settingsProfile}
      hint={c.settingsNameHint}
      error={form.error}
      status={form.done && !changed ? c.settingsSaved : null}
      onSubmit={e => void form.onSubmit(e)}
    >
      <Field
        id="full-name"
        label={c.settingsName}
        value={fullName}
        onChange={e => setFullName(e.target.value)}
        autoComplete="name"
        maxLength={FULL_NAME_MAX_LENGTH}
      />
      <Button
        className="sm:self-start"
        type="submit"
        disabled={form.busy || !changed || !fullName.trim()}
      >
        {c.settingsSave}
      </Button>
    </SettingsSection>
  )
}

function PasswordSection() {
  const c = useCopy()
  const { account } = useSession()
  const [current, setCurrent] = useState('')
  const [next, setNext] = useState('')
  const form = useSubmit(async () => {
    await changePassword(current, next)
    setCurrent('')
    setNext('')
  }, passwordCheckErrorMessage)

  return (
    <SettingsSection
      title={c.settingsPassword}
      hint={c.settingsPasswordHint}
      error={form.error}
      status={form.done && !current && !next ? c.settingsSaved : null}
      onSubmit={e => void form.onSubmit(e)}
    >
      <input
        type="email"
        autoComplete="username"
        value={account?.email ?? ''}
        readOnly
        hidden
      />
      <Field
        id="current-password"
        type="password"
        label={c.settingsCurrentPassword}
        value={current}
        onChange={e => setCurrent(e.target.value)}
        autoComplete="current-password"
        maxLength={ACCOUNT_PASSWORD_MAX_LENGTH}
        required
      />
      <Field
        id="new-password"
        type="password"
        label={c.newPasswordLabel}
        hint={c.accountPasswordHint}
        value={next}
        onChange={e => setNext(e.target.value)}
        autoComplete="new-password"
        minLength={ACCOUNT_PASSWORD_MIN_LENGTH}
        maxLength={ACCOUNT_PASSWORD_MAX_LENGTH}
        required
      />
      <Button
        className="sm:self-start"
        type="submit"
        disabled={form.busy || !current || !next}
      >
        {c.settingsPasswordSave}
      </Button>
    </SettingsSection>
  )
}

function SessionSection() {
  const c = useCopy()
  const { account } = useSession()
  const form = useSubmit(async () => {
    await signOut()
    leaveAccount()
  }, accountErrorMessage)

  return (
    <SettingsSection
      title={c.settingsSession}
      hint={formatTemplate(c.settingsSignedInAs, {
        email: account?.email ?? '',
      })}
      error={form.error}
      onSubmit={e => void form.onSubmit(e)}
    >
      <Button
        className="sm:self-start"
        type="submit"
        variant="secondary"
        disabled={form.busy}
      >
        {c.signOut}
      </Button>
    </SettingsSection>
  )
}

function DeleteSection() {
  const c = useCopy()
  const [open, setOpen] = useState(false)
  const [password, setPassword] = useState('')
  const form = useSubmit(async () => {
    await deleteAccount(password)
    leaveAccount()
  }, passwordCheckErrorMessage)

  return (
    <>
      <SettingsSection
        title={c.settingsDelete}
        hint={c.settingsDeleteHint}
        onSubmit={e => {
          e.preventDefault()
          setPassword('')
          setOpen(true)
        }}
      >
        <Button className="sm:self-start" type="submit" variant="destructive">
          {c.settingsDelete}
        </Button>
      </SettingsSection>
      <AppDialog
        open={open}
        title={c.settingsDelete}
        closeLabel={c.cancel}
        busy={form.busy}
        onClose={() => setOpen(false)}
        onSubmit={e => void form.onSubmit(e)}
      >
        <p className="text-[0.8125rem] leading-snug text-aib-muted dark:text-aib-muted-dark">
          {c.settingsDeleteHint}
        </p>
        <Field
          id="delete-password"
          type="password"
          label={c.settingsDeletePassword}
          value={password}
          onChange={e => setPassword(e.target.value)}
          autoComplete="current-password"
          maxLength={ACCOUNT_PASSWORD_MAX_LENGTH}
          required
        />
        {form.error ? (
          <p className="aib-error" role="alert">
            {form.error}
          </p>
        ) : null}
        <Button
          type="submit"
          variant="destructive"
          disabled={form.busy || !password}
        >
          {c.settingsDeleteConfirm}
        </Button>
      </AppDialog>
    </>
  )
}
