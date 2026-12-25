import { ApiError } from './api'
import { errorMessage } from './error-message'
import { t } from './i18n'

export function signInErrorMessage(err: unknown): string {
  if (!(err instanceof ApiError)) return errorMessage(err)
  if (err.status === 401) return t().errorCredentials
  if (err.status === 409) return t().errorEmailTaken
  if (err.status === 404) return t().errorPasswordLink
  return errorMessage(err)
}

export function accountErrorMessage(err: unknown): string {
  if (err instanceof ApiError && err.status === 401) return t().errorSession
  return errorMessage(err)
}

export function passwordCheckErrorMessage(err: unknown): string {
  if (err instanceof ApiError && err.status === 400) {
    return t().errorCurrentPassword
  }
  return accountErrorMessage(err)
}
