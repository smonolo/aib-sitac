import type {
  Account,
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

export async function deleteAccount(password: string): Promise<void> {
  await sessionRequest('/account', { method: 'DELETE', body: { password } })
}

export function listOwnIncidents(
  query: ListIncidentsQuery
): Promise<ListIncidentsResult> {
  return sessionRequest(`/account/incidents${listQueryString(query)}`)
}
