'use client'

import Link from 'next/link'
import { AuthForm } from '@/components/account/AuthForm'
import { signIn } from '@/lib/account-api'
import { t } from '@/lib/i18n'
import { SUPPORT_EMAIL } from '@/lib/marketing'
import { withNextPath } from '@/lib/next-path'

export function LoginPage({ nextPath }: { nextPath: string }) {
  const c = t()
  return (
    <AuthForm
      title={c.loginTitle}
      lead={c.loginLead}
      submitLabel={c.signIn}
      nextPath={nextPath}
      withEmail
      submit={signIn}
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
