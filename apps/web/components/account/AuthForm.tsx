'use client'

import { useEffect, useState, type FormEvent, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import {
  ACCOUNT_PASSWORD_MAX_LENGTH,
  ACCOUNT_PASSWORD_MIN_LENGTH,
  FULL_NAME_MAX_LENGTH,
  type Account,
} from '@aib-sitac/core'
import { GoogleSignIn } from '@/components/account/GoogleSignIn'
import { PageHeading } from '@/components/layout/PageShell'
import {
  SplitShell,
  type SplitShellSwitch,
} from '@/components/layout/SplitShell'
import { useSession } from '@/components/SessionProvider'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { useCopy } from '@/components/LocaleProvider'

type Props = {
  title: string
  lead: string
  submitLabel: string
  nextPath: string
  withName?: boolean
  withEmail?: boolean
  choosesPassword?: boolean
  replacesSession?: boolean
  withGoogle?: boolean
  switchTo?: SplitShellSwitch
  submit: (credentials: {
    fullName: string
    email: string
    password: string
  }) => Promise<Account>
  toErrorMessage: (err: unknown) => string
  children?: ReactNode
}

export function AuthForm({
  title,
  lead,
  submitLabel,
  nextPath,
  withName = false,
  withEmail = false,
  choosesPassword = false,
  replacesSession = false,
  withGoogle = false,
  switchTo,
  submit,
  toErrorMessage,
  children,
}: Props) {
  const c = useCopy()
  const router = useRouter()
  const { account, setAccount } = useSession()
  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const alreadySignedIn = account !== null && !replacesSession

  useEffect(() => {
    if (alreadySignedIn) router.replace(nextPath)
  }, [alreadySignedIn, nextPath, router])

  const onSubmit = async (e: FormEvent) => {
    e.preventDefault()
    setBusy(true)
    setError(null)
    try {
      setAccount(
        await submit({
          fullName: fullName.trim(),
          email: email.trim(),
          password,
        })
      )
      router.replace(nextPath)
    } catch (err) {
      setError(toErrorMessage(err))
      setBusy(false)
    }
  }

  return (
    <SplitShell switchTo={switchTo}>
      <PageHeading title={title} lead={lead} />
      <form
        onSubmit={e => void onSubmit(e)}
        className="mt-6 flex flex-col gap-4"
      >
        {withName ? (
          <Field
            id="full-name"
            label={c.settingsName}
            hint={c.registerNameHint}
            value={fullName}
            onChange={e => setFullName(e.target.value)}
            autoComplete="name"
            maxLength={FULL_NAME_MAX_LENGTH}
            required
          />
        ) : null}
        {withEmail ? (
          <Field
            id="email"
            type="email"
            label={c.emailLabel}
            value={email}
            onChange={e => setEmail(e.target.value)}
            autoComplete="username"
            maxLength={254}
            required
          />
        ) : null}
        <Field
          id="password"
          type="password"
          label={
            choosesPassword && !withEmail
              ? c.newPasswordLabel
              : c.accountPasswordLabel
          }
          hint={choosesPassword ? c.accountPasswordHint : undefined}
          value={password}
          onChange={e => setPassword(e.target.value)}
          autoComplete={choosesPassword ? 'new-password' : 'current-password'}
          minLength={choosesPassword ? ACCOUNT_PASSWORD_MIN_LENGTH : undefined}
          maxLength={ACCOUNT_PASSWORD_MAX_LENGTH}
          required
        />
        {error ? (
          <p className="aib-error" role="alert">
            {error}
          </p>
        ) : null}
        <Button type="submit" disabled={busy || alreadySignedIn}>
          {busy ? c.loading : submitLabel}
        </Button>
        {withGoogle ? <GoogleSignIn nextPath={nextPath} /> : null}
        {children ? (
          <div className="flex flex-col gap-2 text-[0.8125rem] leading-snug text-aib-muted dark:text-aib-muted-dark">
            {children}
          </div>
        ) : null}
      </form>
    </SplitShell>
  )
}
