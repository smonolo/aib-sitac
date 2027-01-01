import { ApiError, OFFLINE_STATUS } from './api'
import { documentCopy } from './i18n'

export type StatusMessages = Partial<Record<number, string>>

export function errorMessage(
  err: unknown,
  specific: StatusMessages = {}
): string {
  const c = documentCopy()
  if (!(err instanceof ApiError)) return c.errorGeneric
  const message = specific[err.status]
  if (message) return message
  switch (err.status) {
    case OFFLINE_STATUS:
      return c.errorOffline
    case 400:
      return c.errorInvalid
    case 423:
      return c.errorBanned
    case 429:
      return c.errorTooManyRequests
    case 502:
    case 503:
    case 504:
      return c.errorUnavailable
    default:
      return c.errorGeneric
  }
}

export function roomErrorMessage(err: unknown): string {
  const c = documentCopy()
  return errorMessage(err, {
    401: c.errorPassphrase,
    403: c.errorPassphrase,
    404: c.errorNotFound,
    409: c.errorRoomFull,
  })
}
