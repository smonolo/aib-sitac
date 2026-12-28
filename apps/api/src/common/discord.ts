import { setTimeout as sleep } from 'node:timers/promises'
import type { AlertTestResult } from '@aib-sitac/core'
import { WEB_ORIGIN } from './origins'

const WEBHOOK_URL =
  /^https:\/\/(?:(?:ptb|canary)\.)?discord(?:app)?\.com\/api\/(?:v\d+\/)?webhooks\/\d+\/[\w-]+$/
const SENDER = {
  username: 'AIB SITAC',
  avatar_url: `${WEB_ORIGIN}/aib-assets/apple-touch-icon.png`,
}
const ALERT_COLOR = 0xaf2525
const SEND_TIMEOUT_MS = 10_000
const MAX_ATTEMPTS = 4
const MAX_RETRY_DELAY_MS = 60_000
const MAX_PENDING = 100

export type Alert = {
  title: string
  body: string
  url: string
  fields?: Record<string, string>
}

let queue: Promise<void> = Promise.resolve()
let pending = 0

function webhookUrl(): string | null {
  const url = process.env.DISCORD_WEBHOOK_URL?.trim() ?? ''
  return WEBHOOK_URL.test(url) ? url : null
}

export function canSendAlerts(): boolean {
  return webhookUrl() !== null
}

export function warnIfAlertsAreOff(): void {
  if (canSendAlerts()) return
  console.warn(
    process.env.DISCORD_WEBHOOK_URL?.trim()
      ? 'DISCORD_WEBHOOK_URL is not a Discord webhook address: alerts and password requests are off'
      : 'DISCORD_WEBHOOK_URL is not set: alerts and password requests are off'
  )
}

function messageBody({ title, body, url, fields = {} }: Alert): string {
  return JSON.stringify({
    ...SENDER,
    allowed_mentions: { parse: [] },
    embeds: [
      {
        title,
        url,
        description: body,
        color: ALERT_COLOR,
        timestamp: new Date().toISOString(),
        fields: Object.entries(fields).map(([name, value]) => ({
          name,
          value,
        })),
      },
    ],
  })
}

function retryDelayMs(response: Response | null, attempt: number): number {
  const seconds = Number(response?.headers.get('retry-after'))
  const delay = seconds > 0 ? seconds * 1_000 : 2 ** attempt * 1_000
  return Math.min(delay, MAX_RETRY_DELAY_MS)
}

function post(url: string, body: string): Promise<Response | null> {
  return fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body,
    redirect: 'error',
    signal: AbortSignal.timeout(SEND_TIMEOUT_MS),
  }).catch(() => null)
}

async function deliver(url: string, title: string, body: string) {
  for (let attempt = 1; attempt <= MAX_ATTEMPTS; attempt += 1) {
    const response = await post(url, body)
    if (response?.ok) return
    const canRetry =
      !response || response.status === 429 || response.status >= 500
    if (!canRetry || attempt === MAX_ATTEMPTS) {
      console.error(
        `Discord alert not delivered (${response?.status ?? 'no answer'}): ${title}`
      )
      return
    }
    await sleep(retryDelayMs(response, attempt))
  }
}

export function sendAlert(alert: Alert): void {
  const url = webhookUrl()
  if (!url) return
  if (pending >= MAX_PENDING) {
    console.error(`Discord alert dropped, too many waiting: ${alert.title}`)
    return
  }
  const body = messageBody(alert)
  pending += 1
  queue = queue
    .then(() => deliver(url, alert.title, body))
    .finally(() => {
      pending -= 1
    })
}

export async function sendAlertOnce(alert: Alert): Promise<AlertTestResult> {
  const url = webhookUrl()
  if (!url) return 'off'
  const response = await post(url, messageBody(alert))
  return response?.ok ? 'sent' : 'refused'
}

export function alertsSent(): Promise<void> {
  return queue
}
