import { errorMessage, type StatusMessages } from './error-message'
import { documentCopy } from './i18n'

export function loginErrorMessage(err: unknown): string {
  return errorMessage(err, { 401: documentCopy().errorCredentials })
}

export function registerErrorMessage(err: unknown): string {
  return errorMessage(err, { 409: documentCopy().errorEmailTaken })
}

export function newPasswordErrorMessage(err: unknown): string {
  return errorMessage(err, { 404: documentCopy().errorPasswordLink })
}

export function googleErrorMessage(err: unknown): string {
  const c = documentCopy()
  return errorMessage(err, { 404: c.errorGoogle, 409: c.errorEmailTaken })
}

export function googleConnectErrorMessage(err: unknown): string {
  const c = documentCopy()
  return errorMessage(err, { 400: c.passphraseWrong, 404: c.errorGoogle })
}

function signedInErrorMessage(err: unknown, specific: StatusMessages): string {
  return errorMessage(err, { 401: documentCopy().errorSession, ...specific })
}

export function accountErrorMessage(err: unknown): string {
  return signedInErrorMessage(err, {})
}

export function passwordCheckErrorMessage(err: unknown): string {
  return signedInErrorMessage(err, { 400: documentCopy().errorCurrentPassword })
}

export function emailCheckErrorMessage(err: unknown): string {
  return signedInErrorMessage(err, { 400: documentCopy().errorConfirmEmail })
}

export function roomSettingsErrorMessage(err: unknown): string {
  const c = documentCopy()
  return signedInErrorMessage(err, {
    403: c.errorNotOwner,
    404: c.errorNotFound,
  })
}

export function roomClaimErrorMessage(err: unknown): string {
  const c = documentCopy()
  return signedInErrorMessage(err, { 403: c.errorClaim, 404: c.errorNotFound })
}

export function roomEditErrorMessage(err: unknown): string {
  const c = documentCopy()
  return signedInErrorMessage(err, {
    404: c.errorNotFound,
    422: c.adminEditOwnerUnknown,
  })
}

export function userEditErrorMessage(err: unknown): string {
  const c = documentCopy()
  return signedInErrorMessage(err, {
    403: c.adminEditEmailLocked,
    404: c.errorUserNotFound,
    409: c.adminEditEmailTaken,
    422: c.adminEditBanLocked,
  })
}

export function createLinkErrorMessage(err: unknown): string {
  return signedInErrorMessage(err, { 404: documentCopy().errorUserNotFound })
}

export function testAlertErrorMessage(err: unknown): string {
  return signedInErrorMessage(err, {
    404: documentCopy().adminAlertUnavailable,
  })
}
