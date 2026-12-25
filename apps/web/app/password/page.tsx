'use client'

import { AuthForm } from '@/components/account/AuthForm'
import { setPasswordWithLink } from '@/lib/account-api'
import { t } from '@/lib/i18n'
import { ACCOUNT_PATH } from '@/lib/next-path'

export default function PasswordPage() {
  const c = t()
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
    />
  )
}
