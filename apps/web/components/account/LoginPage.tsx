'use client'

import Link from 'next/link'
import { AuthForm } from '@/components/account/AuthForm'
import { LegalNote } from '@/components/account/LegalNote'
import { signIn } from '@/lib/account-api'
import { loginErrorMessage } from '@/lib/account-error'
import { useCopy } from '@/components/LocaleProvider'
import {
  FORGOT_PASSWORD_PATH,
  NEW_INCIDENT_PATH,
  withNextPath,
} from '@/lib/next-path'

export function LoginPage({ nextPath }: { nextPath: string }) {
  const c = useCopy()
  return (
    <AuthForm
      title={c.loginTitle}
      lead={nextPath === NEW_INCIDENT_PATH ? c.loginToCreate : c.loginLead}
      submitLabel={c.signIn}
      nextPath={nextPath}
      withEmail
      withGoogle
      switchTo={{
        prompt: c.loginNoAccount,
        label: c.signUp,
        href: withNextPath('/register', nextPath),
      }}
      submit={({ email, password }) => signIn({ email, password })}
      toErrorMessage={loginErrorMessage}
    >
      <p>
        <Link href={FORGOT_PASSWORD_PATH} className="aib-link">
          {c.loginForgot}
        </Link>
      </p>
      <LegalNote />
    </AuthForm>
  )
}
