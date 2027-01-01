import type {
  AdminIncident,
  AdminIncidentFilter,
  AdminOverview,
  AdminUser,
  AlertKind,
  AlertTestResult,
  Page,
  PasswordLink,
} from '@aib-sitac/core'
import { listQueryString, sessionRequest } from './api'

export type AdminListQuery = { q: string; page: number; pageSize: number }

function batch(path: string, ids: string[]): Promise<{ count: number }> {
  return sessionRequest(`/admin/${path}`, { method: 'POST', body: { ids } })
}

export function getAdminOverview(): Promise<AdminOverview> {
  return sessionRequest('/admin/overview')
}

export function listAdminIncidents(
  query: AdminListQuery & { filter: AdminIncidentFilter }
): Promise<Page<AdminIncident>> {
  return sessionRequest(`/admin/incidents${listQueryString(query)}`)
}

export function listAdminUsers(
  query: AdminListQuery
): Promise<Page<AdminUser>> {
  return sessionRequest(`/admin/users${listQueryString(query)}`)
}

export type AdminIncidentChanges = {
  title?: string
  passphrase?: string | null
  ownerEmail?: string | null
}

export async function updateAdminIncident(
  id: string,
  changes: AdminIncidentChanges
): Promise<void> {
  await sessionRequest(`/admin/incidents/${id}`, {
    method: 'PATCH',
    body: changes,
  })
}

export type AdminUserChanges = {
  email?: string
  fullName?: string
  banned?: boolean
}

export async function updateAdminUser(
  id: string,
  changes: AdminUserChanges
): Promise<void> {
  await sessionRequest(`/admin/users/${id}`, {
    method: 'PATCH',
    body: changes,
  })
}

export function deleteAdminIncidents(ids: string[]) {
  return batch('incidents/delete', ids)
}

export function deleteAdminUsers(ids: string[]) {
  return batch('users/delete', ids)
}

export function createPasswordLink(userId: string): Promise<PasswordLink> {
  return sessionRequest(`/admin/users/${userId}/password-link`, {
    method: 'POST',
  })
}

export function sendTestAlert(
  kind: AlertKind
): Promise<{ result: AlertTestResult }> {
  return sessionRequest('/admin/alerts/test', {
    method: 'POST',
    body: { kind },
  })
}
