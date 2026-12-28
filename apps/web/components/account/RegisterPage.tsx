'use client'

import { AuthForm } from '@/components/account/AuthForm'
import { registerAccount } from '@/lib/account-api'
import { registerErrorMessage } from '@/lib/account-error'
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
      switchTo={{
        prompt: c.registerHasAccount,
        label: c.signIn,
        href: withNextPath('/login', nextPath),
      }}
      submit={registerAccount}
      toErrorMessage={registerErrorMessage}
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
    </AuthForm>
  )
}
