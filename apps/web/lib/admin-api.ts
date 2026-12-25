import type {
  AdminIncident,
  AdminIncidentFilter,
  AdminOverview,
  AdminUser,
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

export function deleteAdminIncidents(ids: string[]) {
  return batch('incidents/delete', ids)
}

export function expireAdminIncidents(ids: string[]) {
  return batch('incidents/expire', ids)
}

export function deleteAdminUsers(ids: string[]) {
  return batch('users/delete', ids)
}

export function createPasswordLink(userId: string): Promise<PasswordLink> {
  return sessionRequest(`/admin/users/${userId}/password-link`, {
    method: 'POST',
  })
}
