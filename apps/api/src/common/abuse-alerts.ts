import type { SitacIncident } from '@aib-sitac/core'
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

function roomUrl(id: string): string {
  return `${WEB_ORIGIN}/i/${id}`
}

export function reportRoomCreated(
  ip: string,
  owner: UserRow,
  room: SitacIncident
): void {
  if (roomBurst.reachedBy(`ip:${ip}`, `user:${owner.id}`)) {
    sendAlert({
      title: 'Molti interventi creati in poco tempo',
      body: `Almeno ${roomBurst.count} in ${roomBurst.minutes} minuti dallo stesso account o visitatore.`,
      url: ADMIN_URL,
      fields: {
        Account: owner.fullName ?? owner.id,
        'Ultimo intervento': room.title,
        Link: roomUrl(room.id),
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
  actorLabel: string | null
): void {
  if (!markBurst.reachedBy(`ip:${ip}`, `room:${incidentId}`)) return
  sendAlert({
    title: 'Moltissimi segni in poco tempo',
    body: `Almeno ${markBurst.count} modifiche in ${markBurst.minutes} minuto dallo stesso visitatore o nello stesso intervento.`,
    url: roomUrl(incidentId),
    fields: { 'Ultimo autore': actorLabel ?? 'Senza nome' },
  })
}

export function reportAccountCreated(ip: string, user: UserRow): void {
  const account = { Nome: user.fullName ?? '', Email: user.email }
  const reason = suspiciousEmailReason(user.email)
  if (reason) {
    sendAlert({
      title: 'Nuovo account con email sospetta',
      body: `${reason}. L’account funziona: controllalo dalla pagina admin.`,
      url: ADMIN_URL,
      fields: account,
    })
  }
  if (accountBurst.reachedBy(`ip:${ip}`)) {
    sendAlert({
      title: 'Molti account creati in poco tempo',
      body: `Almeno ${accountBurst.count} in ${accountBurst.minutes} minuti dallo stesso visitatore.`,
      url: ADMIN_URL,
      fields: account,
    })
  }
}

export function reportPasswordRequest(user: UserRow): void {
  sendAlert({
    title: 'Richiesta di nuova password',
    body: 'Nella pagina admin cerca l’account tra gli utenti, premi «Crea link» e invia il link **solo** a questa email.',
    url: ADMIN_URL,
    fields: { Nome: user.fullName ?? '', Email: user.email },
  })
}
