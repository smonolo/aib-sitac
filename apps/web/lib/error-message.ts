import { ApiError, OFFLINE_STATUS } from './api'
import { documentCopy } from './i18n'

export function errorMessage(err: unknown): string {
  const c = documentCopy()
  if (!(err instanceof ApiError)) return c.errorGeneric
  switch (err.status) {
    case OFFLINE_STATUS:
      return c.errorOffline
    case 400:
      return c.errorInvalid
    case 401:
    case 403:
      return c.errorPassphrase
    case 404:
      return c.errorNotFound
    case 409:
      return c.errorRoomFull
    case 429:
      return c.errorTooManyRequests
    case 503:
      return c.errorUnavailable
    default:
      return c.errorGeneric
  }
}
