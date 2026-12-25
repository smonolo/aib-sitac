'use client'

import Link from 'next/link'
import { AuthForm } from '@/components/account/AuthForm'
import { signIn } from '@/lib/account-api'
import { useCopy } from '@/components/LocaleProvider'
import { SUPPORT_EMAIL } from '@/lib/marketing'
import { NEW_INCIDENT_PATH, withNextPath } from '@/lib/next-path'

export function LoginPage({ nextPath }: { nextPath: string }) {
  const c = useCopy()
  return (
    <AuthForm
      title={c.loginTitle}
      lead={nextPath === NEW_INCIDENT_PATH ? c.loginToCreate : c.loginLead}
      submitLabel={c.signIn}
      nextPath={nextPath}
      withEmail
      submit={({ email, password }) => signIn({ email, password })}
    >
      <p>
        {c.loginNoAccount}{' '}
        <Link href={withNextPath('/register', nextPath)} className="aib-link">
          {c.signUp}
        </Link>
      </p>
      <p>
        {c.loginForgot}{' '}
        <a href={`mailto:${SUPPORT_EMAIL}`} className="aib-link">
          {SUPPORT_EMAIL}
        </a>
      </p>
    </AuthForm>
  )
}
