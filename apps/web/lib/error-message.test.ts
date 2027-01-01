import {
  accountErrorMessage,
  createLinkErrorMessage,
  emailCheckErrorMessage,
  googleConnectErrorMessage,
  googleErrorMessage,
  loginErrorMessage,
  newPasswordErrorMessage,
  passwordCheckErrorMessage,
  registerErrorMessage,
  roomClaimErrorMessage,
  roomEditErrorMessage,
  roomSettingsErrorMessage,
  testAlertErrorMessage,
  userEditErrorMessage,
} from './account-error'
import { ApiError, OFFLINE_STATUS } from './api'
import { errorMessage, roomErrorMessage } from './error-message'
import { copyFor } from './i18n'

const copy = copyFor('it')

const translators = {
  errorMessage,
  roomErrorMessage,
  emailCheckErrorMessage,
  googleConnectErrorMessage,
  googleErrorMessage,
  loginErrorMessage,
  registerErrorMessage,
  newPasswordErrorMessage,
  accountErrorMessage,
  passwordCheckErrorMessage,
  roomSettingsErrorMessage,
  roomClaimErrorMessage,
  roomEditErrorMessage,
  userEditErrorMessage,
  createLinkErrorMessage,
  testAlertErrorMessage,
}

describe('errors that mean the same everywhere', () => {
  test.each(Object.entries(translators))('%s', (_, translate) => {
    expect(translate(new Error('boom'))).toBe(copy.errorGeneric)
    expect(translate(new ApiError('x', 500))).toBe(copy.errorGeneric)
    expect(translate(new ApiError('x', OFFLINE_STATUS))).toBe(copy.errorOffline)
    expect(translate(new ApiError('x', 423))).toBe(copy.errorBanned)
    expect(translate(new ApiError('x', 429))).toBe(copy.errorTooManyRequests)
    expect(translate(new ApiError('x', 502))).toBe(copy.errorUnavailable)
    expect(translate(new ApiError('x', 503))).toBe(copy.errorUnavailable)
  })
})

describe('errors that depend on what was asked', () => {
  test.each([
    ['errorMessage', 400, copy.errorInvalid],
    ['errorMessage', 401, copy.errorGeneric],
    ['errorMessage', 404, copy.errorGeneric],
    ['errorMessage', 409, copy.errorGeneric],
    ['roomErrorMessage', 401, copy.errorPassphrase],
    ['roomErrorMessage', 403, copy.errorPassphrase],
    ['roomErrorMessage', 404, copy.errorNotFound],
    ['roomErrorMessage', 409, copy.errorRoomFull],
    ['loginErrorMessage', 401, copy.errorCredentials],
    ['loginErrorMessage', 404, copy.errorGeneric],
    ['registerErrorMessage', 409, copy.errorEmailTaken],
    ['newPasswordErrorMessage', 404, copy.errorPasswordLink],
    ['googleErrorMessage', 404, copy.errorGoogle],
    ['googleErrorMessage', 409, copy.errorEmailTaken],
    ['googleConnectErrorMessage', 400, copy.passphraseWrong],
    ['googleConnectErrorMessage', 404, copy.errorGoogle],
    ['emailCheckErrorMessage', 400, copy.errorConfirmEmail],
    ['accountErrorMessage', 401, copy.errorSession],
    ['accountErrorMessage', 404, copy.errorGeneric],
    ['passwordCheckErrorMessage', 400, copy.errorCurrentPassword],
    ['roomSettingsErrorMessage', 401, copy.errorSession],
    ['roomSettingsErrorMessage', 403, copy.errorNotOwner],
    ['roomSettingsErrorMessage', 404, copy.errorNotFound],
    ['roomClaimErrorMessage', 403, copy.errorClaim],
    ['roomEditErrorMessage', 404, copy.errorNotFound],
    ['roomEditErrorMessage', 422, copy.adminEditOwnerUnknown],
    ['userEditErrorMessage', 403, copy.adminEditEmailLocked],
    ['userEditErrorMessage', 404, copy.errorUserNotFound],
    ['userEditErrorMessage', 409, copy.adminEditEmailTaken],
    ['userEditErrorMessage', 422, copy.adminEditBanLocked],
    ['createLinkErrorMessage', 404, copy.errorUserNotFound],
    ['testAlertErrorMessage', 401, copy.errorSession],
    ['testAlertErrorMessage', 404, copy.adminAlertUnavailable],
  ] as const)('%s, %i', (name, status, expected) => {
    expect(translators[name](new ApiError('x', status))).toBe(expected)
  })
})
