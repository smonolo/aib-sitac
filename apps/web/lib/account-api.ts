import type {
  Account,
  GoogleSignInResult,
  ListIncidentsQuery,
  ListIncidentsResult,
} from '@aib-sitac/core'
import { listQueryString, sessionRequest } from './api'

type Credentials = { email: string; password: string }

export async function getAccount(): Promise<Account | null> {
  const { account } = await sessionRequest<{ account: Account | null }>(
    '/account'
  )
  return account
}

export function registerAccount(
  credentials: Credentials & { fullName: string }
): Promise<Account> {
  return sessionRequest('/account/register', {
    method: 'POST',
    body: credentials,
  })
}

export function signIn(credentials: Credentials): Promise<Account> {
  return sessionRequest('/account/login', { method: 'POST', body: credentials })
}

export async function isGoogleEnabled(): Promise<boolean> {
  const { enabled } = await sessionRequest<{ enabled: boolean }>(
    '/account/google'
  )
  return enabled
}

export async function openGoogle(): Promise<void> {
  const { url } = await sessionRequest<{ url: string }>(
    '/account/google/start',
    { method: 'POST' }
  )
  window.location.assign(url)
}

export function finishGoogle(
  code: string,
  state: string
): Promise<GoogleSignInResult> {
  return sessionRequest('/account/google/finish', {
    method: 'POST',
    body: { code, state },
  })
}

export function connectGoogle(password: string): Promise<Account> {
  return sessionRequest('/account/google/connect', {
    method: 'POST',
    body: { password },
  })
}

export function disconnectGoogle(): Promise<Account> {
  return sessionRequest('/account/google', { method: 'DELETE' })
}

export async function requestPassword(email: string): Promise<void> {
  await sessionRequest('/account/password-request', {
    method: 'POST',
    body: { email },
  })
}

export function setPasswordWithLink(
  token: string,
  password: string
): Promise<Account> {
  return sessionRequest('/account/password-link', {
    method: 'POST',
    body: { token, password },
  })
}

export async function signOut(): Promise<void> {
  await sessionRequest('/account/logout', { method: 'POST' })
}

export function leaveAccount(): void {
  window.location.replace('/')
}

export function renameAccount(fullName: string): Promise<Account> {
  return sessionRequest('/account', { method: 'PATCH', body: { fullName } })
}

export async function changePassword(
  currentPassword: string,
  newPassword: string
): Promise<void> {
  await sessionRequest('/account/password', {
    method: 'POST',
    body: { currentPassword, newPassword },
  })
}

export async function deleteAccount(
  proof: { password: string } | { email: string }
): Promise<void> {
  await sessionRequest('/account', { method: 'DELETE', body: proof })
}

export function listOwnIncidents(
  query: ListIncidentsQuery
): Promise<ListIncidentsResult> {
  return sessionRequest(`/account/incidents${listQueryString(query)}`)
}
