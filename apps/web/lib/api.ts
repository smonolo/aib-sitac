import type {
  CreatedIncident,
  ListIncidentsQuery,
  ListIncidentsResult,
  SitacEvent,
  SitacIncident,
} from '@aib-sitac/core'

export class ApiError extends Error {
  readonly status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

export function isPassphraseError(err: unknown): boolean {
  return err instanceof ApiError && (err.status === 401 || err.status === 403)
}

export function isNotFoundError(err: unknown): boolean {
  return err instanceof ApiError && err.status === 404
}

export function isSignInError(err: unknown): boolean {
  return err instanceof ApiError && err.status === 401
}

export function isTooManyRequestsError(err: unknown): boolean {
  return err instanceof ApiError && err.status === 429
}

function apiBase(): string {
  if (typeof window !== 'undefined') {
    return process.env.NEXT_PUBLIC_API_URL ?? 'http://localhost:4000'
  }
  return (
    process.env.API_URL ??
    process.env.NEXT_PUBLIC_API_URL ??
    'http://localhost:4000'
  )
}

type CreateIncidentInput = {
  title: string
  centerLng?: number
  centerLat?: number
  zoom?: number
  passphrase?: string | null
  createdBy?: string | null
  withAccount?: boolean
}

function headers(passphrase?: string | null): HeadersInit {
  const h: Record<string, string> = { 'Content-Type': 'application/json' }
  if (passphrase) h['X-Passphrase'] = passphrase
  return h
}

export const OFFLINE_STATUS = 0

const fetchDefaults: RequestInit = { credentials: 'omit' }
const withSession: RequestInit = { credentials: 'include', cache: 'no-store' }

async function request(url: string, init: RequestInit): Promise<Response> {
  try {
    return await fetch(url, init)
  } catch {
    throw new ApiError('Network request failed', OFFLINE_STATUS)
  }
}

async function parseJson<T>(res: Response): Promise<T> {
  if (!res.ok) {
    let message = res.statusText
    try {
      const body = (await res.json()) as { message?: string | string[] }
      if (typeof body.message === 'string') message = body.message
      else if (Array.isArray(body.message) && body.message[0]) {
        message = body.message[0]
      }
    } catch {}
    throw new ApiError(message || `HTTP ${res.status}`, res.status)
  }
  return res.json() as Promise<T>
}

export async function sessionRequest<T>(
  path: string,
  init: { method?: string; body?: unknown; headers?: HeadersInit } = {}
): Promise<T> {
  const res = await request(`${apiBase()}/api${path}`, {
    ...withSession,
    method: init.method ?? 'GET',
    headers: { ...headers(), ...init.headers },
    body: init.body === undefined ? undefined : JSON.stringify(init.body),
  })
  return parseJson(res)
}

export function listQueryString(
  query: Record<string, string | number | undefined>
): string {
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(query)) {
    const text = String(value ?? '').trim()
    if (text) params.set(key, text)
  }
  const qs = params.toString()
  return qs ? `?${qs}` : ''
}

export function createIncident(
  input: CreateIncidentInput
): Promise<CreatedIncident> {
  return sessionRequest('/incidents', { method: 'POST', body: input })
}

export async function listIncidents(
  query: ListIncidentsQuery = {}
): Promise<ListIncidentsResult> {
  const res = await request(
    `${apiBase()}/api/incidents${listQueryString(query)}`,
    { ...fetchDefaults, cache: 'no-store' }
  )
  return parseJson(res)
}

export async function getIncidentGate(
  id: string
): Promise<{ hasPassphrase: boolean }> {
  const res = await request(`${apiBase()}/api/incidents/${id}/gate`, {
    ...fetchDefaults,
    cache: 'no-store',
  })
  return parseJson(res)
}

export function getIncident(
  id: string,
  passphrase?: string | null
): Promise<SitacIncident> {
  return sessionRequest(`/incidents/${id}`, { headers: headers(passphrase) })
}

type UpdateIncidentInput = {
  title?: string
  passphrase?: string | null
}

export function updateIncident(
  id: string,
  input: UpdateIncidentInput,
  access: { passphrase: string | null; ownerKey: string | null }
): Promise<SitacIncident> {
  return sessionRequest(`/incidents/${id}`, {
    method: 'PATCH',
    headers: {
      ...headers(access.passphrase),
      ...(access.ownerKey ? { 'X-Owner-Key': access.ownerKey } : {}),
    },
    body: input,
  })
}

export function claimIncident(
  id: string,
  ownerKey: string
): Promise<SitacIncident> {
  return sessionRequest(`/incidents/${id}/claim`, {
    method: 'POST',
    headers: { 'X-Owner-Key': ownerKey },
  })
}

export async function deleteIncident(id: string): Promise<void> {
  await sessionRequest(`/incidents/${id}`, { method: 'DELETE' })
}

export async function listEvents(
  incidentId: string,
  passphrase?: string | null
): Promise<SitacEvent[]> {
  const res = await request(`${apiBase()}/api/incidents/${incidentId}/events`, {
    ...fetchDefaults,
    headers: headers(passphrase),
    cache: 'no-store',
  })
  return parseJson(res)
}

export async function appendEvent(
  incidentId: string,
  body: {
    op: SitacEvent['op']
    payload: SitacEvent['payload']
    actorLabel?: string | null
  },
  passphrase?: string | null
): Promise<SitacEvent> {
  const res = await request(`${apiBase()}/api/incidents/${incidentId}/events`, {
    ...fetchDefaults,
    method: 'POST',
    headers: headers(passphrase),
    body: JSON.stringify(body),
  })
  return parseJson(res)
}

export function eventsStreamUrl(incidentId: string): string {
  return `${apiBase()}/api/incidents/${incidentId}/events/stream`
}
