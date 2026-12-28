import type { Request } from 'express'
import { ALERT_KINDS } from '@aib-sitac/core'
import { AccountsController } from '../src/accounts/accounts.controller'
import type { AccountsService } from '../src/accounts/accounts.service'
import {
  BurstDetector,
  reportAccountCreated,
  reportMarkChange,
  reportRoomCreated,
  sendTestAlert,
} from '../src/common/abuse-alerts'
import { alertsSent, canSendAlerts, sendAlert } from '../src/common/discord'
import { suspiciousEmailReason } from '../src/common/suspicious-email'
import type { UserRow } from '../src/db/index'
import type { IncidentsService } from '../src/incidents/incidents.service'

const WEBHOOK = 'https://discord.com/api/webhooks/123/abc_DEF-456'
const user = {
  id: 'u1',
  email: 'mara.rossi@gmail.com',
  fullName: 'Mara Rossi',
} as UserRow
const fetchMock = jest.fn()

async function sentMessages() {
  await alertsSent()
  return fetchMock.mock.calls.map(([, init]) => JSON.parse(init.body))
}

async function expectOnlyLinksToAdmin(id: string) {
  const messages = JSON.stringify(await sentMessages())
  expect(messages).toContain(`https://sitac.aib.smnl.dev/admin?user=${id}`)
  expect(messages).not.toMatch(/Mara|Rossi|@/)
}

async function sentTitles(): Promise<string[]> {
  return (await sentMessages()).map(message => message.embeds[0].title)
}

beforeEach(() => {
  process.env.DISCORD_WEBHOOK_URL = WEBHOOK
  fetchMock.mockReset().mockResolvedValue(new Response(null, { status: 204 }))
  global.fetch = fetchMock
})

afterEach(() => {
  delete process.env.DISCORD_WEBHOOK_URL
  jest.restoreAllMocks()
})

describe('Discord messages', () => {
  const alert = { title: 'Prova', body: 'Testo', url: 'https://example.com' }

  test.each([
    ['', false],
    ['https://example.com/api/webhooks/123/abc', false],
    ['http://discord.com/api/webhooks/123/abc', false],
    ['https://discord.com.example.com/api/webhooks/123/abc', false],
    [WEBHOOK, true],
  ])('only a Discord webhook is accepted: %s', async (url, expected) => {
    process.env.DISCORD_WEBHOOK_URL = url
    expect(canSendAlerts()).toBe(expected)
    sendAlert(alert)
    await alertsSent()
    expect(fetchMock).toHaveBeenCalledTimes(expected ? 1 : 0)
  })

  test('has the name and image of the app, and pings nobody', async () => {
    sendAlert(alert)
    const [message] = await sentMessages()
    expect(message).toMatchObject({
      username: 'AIB SITAC',
      avatar_url: 'https://sitac.aib.smnl.dev/aib-assets/apple-touch-icon.png',
      allowed_mentions: { parse: [] },
    })
  })

  test('waits and retries when Discord asks to slow down', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(null, { status: 429, headers: { 'retry-after': '0.01' } })
    )
    sendAlert(alert)
    await alertsSent()
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  test('a refused message is logged without the webhook address', async () => {
    const log = jest.spyOn(console, 'error').mockImplementation()
    fetchMock.mockResolvedValueOnce(new Response(null, { status: 404 }))
    sendAlert(alert)
    await alertsSent()
    expect(fetchMock).toHaveBeenCalledTimes(1)
    expect(log).toHaveBeenCalledTimes(1)
    expect(String(log.mock.calls[0])).not.toContain('webhooks')
  })
})

describe('signs of abuse', () => {
  test('a burst is reported once, then stays quiet', () => {
    const burst = new BurstDetector(3, 1)
    const results = Array.from({ length: 6 }, () => burst.reachedBy('a', 'b'))
    expect(results).toEqual([false, false, true, false, false, false])
    expect(burst.reachedBy('c')).toBe(false)
  })

  test('a slow pace is never a burst', () => {
    const burst = new BurstDetector(3, 1)
    let now = 1_000_000
    jest.spyOn(Date, 'now').mockImplementation(() => (now += 31_000))
    const results = Array.from({ length: 20 }, () => burst.reachedBy('a'))
    expect(results).not.toContain(true)
  })

  test('four rooms from one account, even from different places', async () => {
    for (let i = 0; i < 3; i += 1)
      reportRoomCreated(`198.51.100.${i}`, user.id, 'r1')
    expect(await sentTitles()).toEqual([])
    reportRoomCreated('198.51.100.9', user.id, 'r1')
    expect(await sentTitles()).toEqual([
      'Molti interventi creati in poco tempo',
    ])
    await expectOnlyLinksToAdmin(user.id)
  })

  test('a hundred marks in a minute, without the visitor address', async () => {
    for (let i = 0; i < 110; i += 1) {
      reportMarkChange('198.51.100.77', 'room-1', null)
    }
    expect(await sentTitles()).toEqual(['Moltissimi segni in poco tempo'])
    expect(JSON.stringify(await sentMessages())).not.toContain('198.51.100.77')
  })

  test('only suspicious emails are reported at sign-up', async () => {
    reportAccountCreated('198.51.100.20', user)
    expect(await sentTitles()).toEqual([])
    reportAccountCreated('198.51.100.21', {
      ...user,
      email: 'x@sub.mailinator.com',
    })
    expect(await sentTitles()).toEqual(['Nuovo account con email sospetta'])
    await expectOnlyLinksToAdmin(user.id)
  })

  test.each([
    ['mara.rossi@gmail.com', false],
    ['rossi851231@libero.it', false],
    ['schwarzschmidt@web.de', false],
    ['m.rossi2@comune.sondrio.it', false],
    ['tempo@mail.com', false],
    ['qualcuno@yopmail.com', true],
    ['prova@example.com', true],
    ['a7k2p9x4@gmail.com', true],
    ['xkqzwvtrbn@gmail.com', true],
  ])('%s suspicious: %s', (email, expected) => {
    expect(suspiciousEmailReason(email) !== null).toBe(expected)
  })
})

describe('test alerts', () => {
  test.each(ALERT_KINDS)('%s is marked as a test', async kind => {
    expect(await sendTestAlert(kind, user.id)).toBe('sent')
    const [title] = await sentTitles()
    expect(title).toMatch(/^\[PROVA\] ./)
    expect(JSON.stringify(await sentMessages())).not.toContain('undefined')
  })

  test('says when Discord refuses, without trying again', async () => {
    fetchMock.mockResolvedValue(new Response(null, { status: 404 }))
    expect(await sendTestAlert('markBurst', user.id)).toBe('refused')
    fetchMock.mockRejectedValue(new Error('offline'))
    expect(await sendTestAlert('markBurst', user.id)).toBe('refused')
    expect(fetchMock).toHaveBeenCalledTimes(2)
  })

  test('says when alerts are off', async () => {
    delete process.env.DISCORD_WEBHOOK_URL
    expect(await sendTestAlert('markBurst', user.id)).toBe('off')
    expect(fetchMock).not.toHaveBeenCalled()
  })
})

describe('password requests', () => {
  const findByEmail = jest.fn()
  const controller = new AccountsController(
    { findByEmail } as unknown as AccountsService,
    {} as IncidentsService
  )
  const send = (ip: string, email = user.email) =>
    controller.requestPassword({ email }, {
      headers: { origin: 'https://sitac.aib.smnl.dev' },
      socket: { remoteAddress: ip },
    } as unknown as Request)

  test('answers the same for unknown accounts, but reports only real ones', async () => {
    findByEmail.mockResolvedValueOnce(null)
    const unknown = await send('203.0.113.31', 'nessuno@gmail.com')
    expect(await sentTitles()).toEqual([])
    findByEmail.mockResolvedValue(user)
    expect(await send('203.0.113.31')).toEqual(unknown)
    await send('203.0.113.32')
    expect(await sentTitles()).toEqual(['Richiesta di nuova password'])
    await expectOnlyLinksToAdmin(user.id)
  })

  test('fails openly when nobody would be told', async () => {
    delete process.env.DISCORD_WEBHOOK_URL
    await expect(send('203.0.113.33')).rejects.toMatchObject({ status: 503 })
  })

  test('is limited per visitor', async () => {
    findByEmail.mockResolvedValue(null)
    for (let i = 0; i < 5; i += 1) await send('203.0.113.34')
    await expect(send('203.0.113.34')).rejects.toMatchObject({ status: 429 })
  })
})
