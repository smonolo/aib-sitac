'use client'

import Link from 'next/link'
import { AuthForm } from '@/components/account/AuthForm'
import { registerAccount } from '@/lib/account-api'
import { t } from '@/lib/i18n'
import { MARKETING_URLS } from '@/lib/marketing'
import { withNextPath } from '@/lib/next-path'

export function RegisterPage({ nextPath }: { nextPath: string }) {
  const c = t()
  return (
    <AuthForm
      title={c.registerTitle}
      lead={c.registerLead}
      submitLabel={c.signUp}
      nextPath={nextPath}
      withEmail
      choosesPassword
      submit={registerAccount}
    >
      <p>
        {c.registerLegal}{' '}
        <a
          href={MARKETING_URLS.terms}
          target="_blank"
          rel="noopener noreferrer"
          className="aib-link"
        >
          {c.terms}
        </a>{' '}
        {c.registerLegalAnd}{' '}
        <a
          href={MARKETING_URLS.privacy}
          target="_blank"
          rel="noopener noreferrer"
          className="aib-link"
        >
          {c.privacy}
        </a>
        .
      </p>
      <p>
        {c.registerHasAccount}{' '}
        <Link href={withNextPath('/login', nextPath)} className="aib-link">
          {c.signIn}
        </Link>
      </p>
    </AuthForm>
  )
}
