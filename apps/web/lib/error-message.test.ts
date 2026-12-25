import { ApiError, OFFLINE_STATUS } from './api'
import { errorMessage } from './error-message'
import { copyFor } from './i18n'

const copy = copyFor('it')

describe('errorMessage', () => {
  test.each([
    [new ApiError('x', OFFLINE_STATUS), copy.errorOffline],
    [new ApiError('Invalid body', 400), copy.errorInvalid],
    [new ApiError('Password required', 401), copy.errorPassphrase],
    [new ApiError('Invalid password', 403), copy.errorPassphrase],
    [new ApiError('Incident not found', 404), copy.errorNotFound],
    [new ApiError('Too many requests', 429), copy.errorTooManyRequests],
    [new ApiError('Room is full', 409), copy.errorRoomFull],
    [new ApiError('Storage limit reached', 503), copy.errorUnavailable],
    [new ApiError('Internal server error', 500), copy.errorGeneric],
    [new Error('boom'), copy.errorGeneric],
  ])('translates %s', (err, expected) => {
    expect(errorMessage(err)).toBe(expected)
  })
})
