'use client'

import Link from 'next/link'
import { AuthForm } from '@/components/account/AuthForm'
import { registerAccount } from '@/lib/account-api'
import { useCopy, useLocale } from '@/components/LocaleProvider'
import { marketingUrls } from '@/lib/marketing'
import { NEW_INCIDENT_PATH, withNextPath } from '@/lib/next-path'

export function RegisterPage({ nextPath }: { nextPath: string }) {
  const c = useCopy()
  const urls = marketingUrls(useLocale().locale)
  return (
    <AuthForm
      title={c.registerTitle}
      lead={
        nextPath === NEW_INCIDENT_PATH ? c.registerToCreate : c.registerLead
      }
      submitLabel={c.signUp}
      nextPath={nextPath}
      withName
      withEmail
      choosesPassword
      submit={registerAccount}
    >
      <p>
        {c.registerLegal}{' '}
        <a
          href={urls.terms}
          target="_blank"
          rel="noopener noreferrer"
          className="aib-link"
        >
          {c.terms}
        </a>{' '}
        {c.registerLegalAnd}{' '}
        <a
          href={urls.privacy}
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
