'use client'

import Link from 'next/link'
import { AuthForm } from '@/components/account/AuthForm'
import { setPasswordWithLink } from '@/lib/account-api'
import { useCopy } from '@/components/LocaleProvider'
import { ACCOUNT_PATH, FORGOT_PASSWORD_PATH } from '@/lib/next-path'

export default function PasswordPage() {
  const c = useCopy()
  return (
    <AuthForm
      title={c.newPasswordTitle}
      lead={c.newPasswordLead}
      submitLabel={c.newPasswordSave}
      nextPath={ACCOUNT_PATH}
      choosesPassword
      replacesSession
      submit={({ password }) =>
        setPasswordWithLink(window.location.hash.slice(1), password)
      }
    >
      <p>
        <Link href={FORGOT_PASSWORD_PATH} className="aib-link">
          {c.newPasswordLink}
        </Link>
      </p>
    </AuthForm>
  )
}
