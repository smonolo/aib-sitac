'use client'

import { AuthForm } from '@/components/account/AuthForm'
import { LegalNote } from '@/components/account/LegalNote'
import { registerAccount } from '@/lib/account-api'
import { registerErrorMessage } from '@/lib/account-error'
import { useCopy } from '@/components/LocaleProvider'
import { NEW_INCIDENT_PATH, withNextPath } from '@/lib/next-path'

export function RegisterPage({ nextPath }: { nextPath: string }) {
  const c = useCopy()
  return (
    <AuthForm
      title={c.registerTitle}
      lead={
        nextPath === NEW_INCIDENT_PATH ? c.registerToCreate : c.registerLead
      }
      submitLabel={c.signUp}
      nextPath={nextPath}
      withName
      withGoogle
      withEmail
      choosesPassword
      switchTo={{
        prompt: c.registerHasAccount,
        label: c.signIn,
        href: withNextPath('/login', nextPath),
      }}
      submit={registerAccount}
      toErrorMessage={registerErrorMessage}
    >
      <LegalNote />
    </AuthForm>
  )
}
