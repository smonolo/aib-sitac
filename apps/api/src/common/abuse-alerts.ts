import type { AlertKind, AlertTestResult } from '@aib-sitac/core'
import type { UserRow } from '../db/index'
import { sendAlert, sendAlertOnce, type Alert } from './discord'
import { WEB_ORIGIN } from './origins'
import { RateLimiter } from './security'
import { suspiciousEmailReason } from './suspicious-email'

const MINUTE_MS = 60_000
const ALERT_COOLDOWN_MS = 60 * MINUTE_MS
const ADMIN_URL = `${WEB_ORIGIN}/admin`
const SAMPLE_INCIDENT_ID = '00000000-0000-0000-0000-000000000000'

export class BurstDetector {
  private readonly recent: RateLimiter
  private readonly alerted = new RateLimiter(1, ALERT_COOLDOWN_MS)

  constructor(
    readonly count: number,
    readonly minutes: number
  ) {
    this.recent = new RateLimiter(count - 1, minutes * MINUTE_MS)
  }

  reachedBy(...keys: string[]): boolean {
    const firstAlerts = keys
      .filter(key => !this.recent.check(key))
      .map(key => this.alerted.check(key))
    return firstAlerts.length > 0 && firstAlerts.every(Boolean)
  }
}

const roomBurst = new BurstDetector(4, 10)
const overallRoomBurst = new BurstDetector(20, 10)
const markBurst = new BurstDetector(100, 1)
const accountBurst = new BurstDetector(3, 60)

function adminUrl(kind: 'user' | 'incident', id: string): string {
  return `${ADMIN_URL}?${kind}=${id}`
}

function adminLink(kind: 'user' | 'incident', id: string): string {
  return `[${id}](${adminUrl(kind, id)})`
}

type WithUser = { userId: string }
type WithIncident = { incidentId: string }

const ALERTS = {
  passwordRequest: ({ userId }: WithUser) => ({
    title: 'Richiesta di nuova password',
    body: 'Apri l’account nella pagina admin, premi «Crea link» e invia il link **solo** all’email che vedi lì.',
    url: adminUrl('user', userId),
    fields: { Account: adminLink('user', userId) },
  }),
  roomBurst: ({ userId, incidentId }: WithUser & WithIncident) => ({
    title: 'Molti interventi creati in poco tempo',
    body: `Almeno ${roomBurst.count} in ${roomBurst.minutes} minuti dallo stesso account o visitatore.`,
    url: adminUrl('user', userId),
    fields: {
      Account: adminLink('user', userId),
      'Ultimo intervento': adminLink('incident', incidentId),
    },
  }),
  overallRoomBurst: () => ({
    title: 'Ondata di nuovi interventi',
    body: `Almeno ${overallRoomBurst.count} in ${overallRoomBurst.minutes} minuti, contando tutti i visitatori.`,
    url: ADMIN_URL,
  }),
  markBurst: ({
    userId,
    incidentId,
  }: WithIncident & { userId: string | null }) => ({
    title: 'Moltissimi segni in poco tempo',
    body: `Almeno ${markBurst.count} modifiche in ${markBurst.minutes} minuto dallo stesso visitatore o nello stesso intervento.`,
    url: adminUrl('incident', incidentId),
    fields: {
      Intervento: adminLink('incident', incidentId),
      'Ultimo autore': userId ? adminLink('user', userId) : 'Ospite',
    },
  }),
  accountBurst: ({ userId }: WithUser) => ({
    title: 'Molti account creati in poco tempo',
    body: `Almeno ${accountBurst.count} in ${accountBurst.minutes} minuti dallo stesso visitatore.`,
    url: adminUrl('user', userId),
    fields: { 'Ultimo account': adminLink('user', userId) },
  }),
  suspiciousEmail: ({ userId, reason }: WithUser & { reason: string }) => ({
    title: 'Nuovo account con email sospetta',
    body: `${reason}. L’account funziona: controllalo dalla pagina admin.`,
    url: adminUrl('user', userId),
    fields: { Account: adminLink('user', userId) },
  }),
} satisfies Record<AlertKind, (subject: never) => Alert>

export function sendTestAlert(
  kind: AlertKind,
  adminId: string
): Promise<AlertTestResult> {
  const alert: Alert = ALERTS[kind]({
    userId: adminId,
    incidentId: SAMPLE_INCIDENT_ID,
    reason: 'Motivo di esempio',
  })
  return sendAlertOnce({
    ...alert,
    title: `[PROVA] ${alert.title}`,
    body: `**Messaggio di prova: non è successo nulla.**\n${alert.body}`,
  })
}

export function reportRoomCreated(
  ip: string,
  ownerId: string,
  roomId: string
): void {
  if (roomBurst.reachedBy(`ip:${ip}`, `user:${ownerId}`)) {
    sendAlert(ALERTS.roomBurst({ userId: ownerId, incidentId: roomId }))
  }
  if (overallRoomBurst.reachedBy('all')) sendAlert(ALERTS.overallRoomBurst())
}

export function reportMarkChange(
  ip: string,
  incidentId: string,
  userId: string | null
): void {
  if (!markBurst.reachedBy(`ip:${ip}`, `room:${incidentId}`)) return
  sendAlert(ALERTS.markBurst({ userId, incidentId }))
}

export function reportAccountCreated(ip: string, user: UserRow): void {
  const reason = suspiciousEmailReason(user.email)
  if (reason) sendAlert(ALERTS.suspiciousEmail({ userId: user.id, reason }))
  if (accountBurst.reachedBy(`ip:${ip}`)) {
    sendAlert(ALERTS.accountBurst({ userId: user.id }))
  }
}

export function reportPasswordRequest(userId: string): void {
  sendAlert(ALERTS.passwordRequest({ userId }))
}
