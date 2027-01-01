import type { GeometryKind, SymbolId } from './symbols'

export const EVENT_OPS = [
  'upsert_feature',
  'delete_feature',
  'named_snapshot',
  'set_view',
] as const

export type EventOp = (typeof EVENT_OPS)[number]

export type LonLat = [number, number]

export type SitacGeometry =
  | { type: 'Point'; coordinates: LonLat }
  | { type: 'LineString'; coordinates: LonLat[] }
  | { type: 'Polygon'; coordinates: LonLat[][] }

export type FeatureProps = {
  symbolId: SymbolId
  geometryKind: GeometryKind
  label?: string
  note?: string
  estimated?: boolean
  color?: string
}

export type SitacFeature = {
  id: string
  geometry: SitacGeometry
  properties: FeatureProps
  updatedAt: string
}

export type UpsertFeaturePayload = {
  featureId: string
  geometry: SitacGeometry
  properties: FeatureProps
}

export type DeleteFeaturePayload = {
  featureId: string
}

export type NamedSnapshotPayload = {
  name: string
}

export type SetViewPayload = {
  center: LonLat
  zoom: number
}

export type SitacEventPayload =
  | UpsertFeaturePayload
  | DeleteFeaturePayload
  | NamedSnapshotPayload
  | SetViewPayload

type SitacEventBase = {
  id: string
  incidentId: string
  ts: string
  actorLabel: string | null
}

export type SitacEvent =
  | (SitacEventBase & {
      op: 'upsert_feature'
      payload: UpsertFeaturePayload
    })
  | (SitacEventBase & {
      op: 'delete_feature'
      payload: DeleteFeaturePayload
    })
  | (SitacEventBase & {
      op: 'named_snapshot'
      payload: NamedSnapshotPayload
    })
  | (SitacEventBase & { op: 'set_view'; payload: SetViewPayload })

export type SitacIncident = {
  id: string
  title: string
  createdAt: string
  createdBy: string | null
  centerLng: number
  centerLat: number
  zoom: number
  hasPassphrase: boolean
  hasOwner: boolean
  isOwner: boolean
  schemaVersion: number
}

export const ACCOUNT_PASSWORD_MIN_LENGTH = 10
export const ACCOUNT_PASSWORD_MAX_LENGTH = 200
export const FULL_NAME_MAX_LENGTH = 80

export type Account = {
  id: string
  email: string
  fullName: string | null
  isAdmin: boolean
  isBanned: boolean
  createdAt: string
  hasPassword: boolean
  hasGoogle: boolean
}

export type GoogleSignInResult =
  { account: Account } | { account: null; email: string }

export type NamedMoment = {
  eventId: string
  ts: string
  name: string
}

export const DEFAULT_CENTER: { lng: number; lat: number; zoom: number } = {
  lng: 9.19,
  lat: 45.46,
  zoom: 12,
}

export const ROME_TZ = 'Europe/Rome' as const

export type ListIncidentsQuery = {
  q?: string
  from?: string
  to?: string
  page?: number
  pageSize?: number
}

export type Page<T> = {
  items: T[]
  page: number
  pageSize: number
  total: number
  totalPages: number
}

export type ListIncidentsResult = Page<SitacIncident>

export const ADMIN_INCIDENT_FILTERS = [
  'all',
  'account',
  'unowned',
  'empty',
  'inactive',
] as const

export type AdminIncidentFilter = (typeof ADMIN_INCIDENT_FILTERS)[number]

export const ADMIN_BATCH_LIMIT = 100

export const ALERT_KINDS = [
  'passwordRequest',
  'roomBurst',
  'overallRoomBurst',
  'markBurst',
  'accountBurst',
  'suspiciousEmail',
] as const

export type AlertKind = (typeof ALERT_KINDS)[number]

export type AlertTestResult = 'sent' | 'refused' | 'off'

export type AdminOverview = {
  users: number
  incidents: number
  unownedIncidents: number
  storageBytes: number
  storageLimitBytes: number
}

export type AdminIncident = {
  id: string
  title: string
  createdAt: string
  createdBy: string | null
  ownerEmail: string | null
  hasPassphrase: boolean
  changes: number
  bytes: number
  lastActivityAt: string
}

export type AdminUser = {
  id: string
  email: string
  fullName: string | null
  createdAt: string
  lastLoginAt: string | null
  incidents: number
  isAdmin: boolean
  isBanned: boolean
}

export type PasswordLink = { token: string; expiresAt: string }
