import type { UserRow } from '../db/index'
import { sendAlert } from './discord'
import { WEB_ORIGIN } from './origins'
import { RateLimiter } from './security'
import { suspiciousEmailReason } from './suspicious-email'

const MINUTE_MS = 60_000
const ALERT_COOLDOWN_MS = 60 * MINUTE_MS
const ADMIN_URL = `${WEB_ORIGIN}/admin`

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

export function reportRoomCreated(
  ip: string,
  ownerId: string,
  roomId: string
): void {
  if (roomBurst.reachedBy(`ip:${ip}`, `user:${ownerId}`)) {
    sendAlert({
      title: 'Molti interventi creati in poco tempo',
      body: `Almeno ${roomBurst.count} in ${roomBurst.minutes} minuti dallo stesso account o visitatore.`,
      url: adminUrl('user', ownerId),
      fields: {
        Account: adminLink('user', ownerId),
        'Ultimo intervento': adminLink('incident', roomId),
      },
    })
  }
  if (overallRoomBurst.reachedBy('all')) {
    sendAlert({
      title: 'Ondata di nuovi interventi',
      body: `Almeno ${overallRoomBurst.count} in ${overallRoomBurst.minutes} minuti, contando tutti i visitatori.`,
      url: ADMIN_URL,
    })
  }
}

export function reportMarkChange(
  ip: string,
  incidentId: string,
  userId: string | null
): void {
  if (!markBurst.reachedBy(`ip:${ip}`, `room:${incidentId}`)) return
  sendAlert({
    title: 'Moltissimi segni in poco tempo',
    body: `Almeno ${markBurst.count} modifiche in ${markBurst.minutes} minuto dallo stesso visitatore o nello stesso intervento.`,
    url: adminUrl('incident', incidentId),
    fields: {
      Intervento: adminLink('incident', incidentId),
      'Ultimo autore': userId ? adminLink('user', userId) : 'Ospite',
    },
  })
}

export function reportAccountCreated(ip: string, user: UserRow): void {
  const url = adminUrl('user', user.id)
  const link = adminLink('user', user.id)
  const reason = suspiciousEmailReason(user.email)
  if (reason) {
    sendAlert({
      title: 'Nuovo account con email sospetta',
      body: `${reason}. L’account funziona: controllalo dalla pagina admin.`,
      url,
      fields: { Account: link },
    })
  }
  if (accountBurst.reachedBy(`ip:${ip}`)) {
    sendAlert({
      title: 'Molti account creati in poco tempo',
      body: `Almeno ${accountBurst.count} in ${accountBurst.minutes} minuti dallo stesso visitatore.`,
      url,
      fields: { 'Ultimo account': link },
    })
  }
}

export function reportPasswordRequest(userId: string): void {
  sendAlert({
    title: 'Richiesta di nuova password',
    body: 'Apri l’account nella pagina admin, premi «Crea link» e invia il link **solo** all’email che vedi lì.',
    url: adminUrl('user', userId),
    fields: { Account: adminLink('user', userId) },
  })
}
