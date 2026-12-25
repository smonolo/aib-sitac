import { ApiError, OFFLINE_STATUS } from './api'
import { t } from './i18n'

export function errorMessage(err: unknown): string {
  const c = t()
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
    case 429:
      return c.errorTooManyRequests
    default:
      return c.errorGeneric
  }
}
