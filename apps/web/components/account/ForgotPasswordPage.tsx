'use client'

import { useState } from 'react'
import { PageHeading } from '@/components/layout/PageShell'
import { SplitShell } from '@/components/layout/SplitShell'
import { useCopy } from '@/components/LocaleProvider'
import { Button } from '@/components/ui/button'
import { Field } from '@/components/ui/field'
import { requestPassword } from '@/lib/account-api'
import { errorMessage } from '@/lib/error-message'
import { useSubmit } from '@/lib/use-submit'

export function ForgotPasswordPage() {
  const c = useCopy()
  const [email, setEmail] = useState('')
  const [sent, setSent] = useState(false)
  const { busy, error, onSubmit } = useSubmit(async () => {
    await requestPassword(email.trim())
    setSent(true)
  }, errorMessage)

  return (
    <SplitShell
      switchTo={{
        prompt: c.forgotRemembered,
        label: c.signIn,
        href: '/login',
      }}
    >
      <div role="status">
        <PageHeading
          title={sent ? c.forgotSentTitle : c.forgotTitle}
          lead={sent ? c.forgotSentLead : c.forgotLead}
        />
      </div>
      {sent ? null : (
        <form
          onSubmit={e => void onSubmit(e)}
          className="mt-6 flex flex-col gap-4"
        >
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
          {error ? (
            <p className="aib-error" role="alert">
              {error}
            </p>
          ) : null}
          <Button type="submit" disabled={busy}>
            {busy ? c.loading : c.forgotSubmit}
          </Button>
        </form>
      )}
    </SplitShell>
  )
}
