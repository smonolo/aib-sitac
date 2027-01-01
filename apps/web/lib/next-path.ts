const HERE = 'https://app.invalid'
export const ACCOUNT_PATH = '/account'
export const NEW_INCIDENT_PATH = '/new'
export const FORGOT_PASSWORD_PATH = '/forgot-password'

const NEXT_PATH_KEY = 'aib-sitac-next'

export function rememberNextPath(next: string): void {
  try {
    sessionStorage.setItem(NEXT_PATH_KEY, next)
  } catch {}
}

export function takeNextPath(): string {
  try {
    const next = sessionStorage.getItem(NEXT_PATH_KEY)
    sessionStorage.removeItem(NEXT_PATH_KEY)
    return safeNextPath(next ?? undefined)
  } catch {
    return ACCOUNT_PATH
  }
}

export function safeNextPath(next: string | string[] | undefined): string {
  if (typeof next !== 'string' || !next.startsWith('/')) return ACCOUNT_PATH
  try {
    const url = new URL(next, HERE)
    if (url.origin !== HERE) return ACCOUNT_PATH
    return `${url.pathname}${url.search}`
  } catch {
    return ACCOUNT_PATH
  }
}

export function withNextPath(path: string, next: string): string {
  return next === ACCOUNT_PATH
    ? path
    : `${path}?next=${encodeURIComponent(next)}`
}
