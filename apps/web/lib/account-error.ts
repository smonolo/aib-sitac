import { ApiError } from './api'
import { errorMessage } from './error-message'
import { documentCopy } from './i18n'

export function signInErrorMessage(err: unknown): string {
  if (!(err instanceof ApiError)) return errorMessage(err)
  if (err.status === 401) return documentCopy().errorCredentials
  if (err.status === 409) return documentCopy().errorEmailTaken
  if (err.status === 404) return documentCopy().errorPasswordLink
  return errorMessage(err)
}

export function accountErrorMessage(err: unknown): string {
  if (err instanceof ApiError && err.status === 401)
    return documentCopy().errorSession
  return errorMessage(err)
}

export function roomEditErrorMessage(err: unknown): string {
  if (err instanceof ApiError && err.status === 422) {
    return documentCopy().adminEditOwnerUnknown
  }
  return accountErrorMessage(err)
}

export function userEditErrorMessage(err: unknown): string {
  if (err instanceof ApiError && err.status === 409) {
    return documentCopy().adminEditEmailTaken
  }
  return accountErrorMessage(err)
}

export function passwordCheckErrorMessage(err: unknown): string {
  if (err instanceof ApiError && err.status === 400) {
    return documentCopy().errorCurrentPassword
  }
  return accountErrorMessage(err)
}
