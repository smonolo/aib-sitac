import type { Request, Response } from 'express'
import { AccountsController } from '../src/accounts/accounts.controller'
import { AccountsService } from '../src/accounts/accounts.service'
import { EventsController } from '../src/events/events.controller'
import type { EventsService } from '../src/events/events.service'
import { IncidentsController } from '../src/incidents/incidents.controller'
import type { IncidentsService } from '../src/incidents/incidents.service'

const ROOM_ID = '550e8400-e29b-41d4-a716-446655440000'
const now = new Date()
const banned = {
  id: 'u1',
  email: 'mara@example.com',
  fullName: 'Mara Rossi',
  passwordHash: 'hash',
  googleId: null,
  emailVerifiedAt: now,
  lastLoginAt: now,
  createdAt: now,
  bannedAt: now,
}
const request = {
  headers: { origin: 'https://sitac.openaib.io' },
  socket: { remoteAddress: '203.0.113.20' },
} as unknown as Request
const response = {
  cookie: jest.fn(),
  clearCookie: jest.fn(),
  append: jest.fn(),
  setHeader: jest.fn(),
} as unknown as Response

const accounts = new AccountsService()
const rooms = {} as IncidentsService
const account = new AccountsController(accounts, rooms)
const incidents = new IncidentsController(rooms, accounts)
const events = new EventsController({} as EventsService, rooms, accounts)

describe('a banned account', () => {
  beforeEach(() => {
    jest.restoreAllMocks()
    jest.spyOn(accounts, 'currentUser').mockResolvedValue(banned)
  })

  test.each<[string, () => Promise<unknown>]>([
    ['list its rooms', () => account.ownIncidents({}, request)],
    ['change its name', () => account.rename({ fullName: 'Anna' }, request)],
    ['change its password', () => account.changePassword({}, request)],
    ['delete itself', () => account.delete({}, request, response)],
    ['create a room', () => incidents.create({ title: 'Bosco' }, request)],
    ['edit a room', () => incidents.update(ROOM_ID, { title: 'A' }, request)],
    ['claim a room', () => incidents.claim(ROOM_ID, 'key', request)],
    ['delete a room', () => incidents.delete(ROOM_ID, request)],
    [
      'change marks',
      () =>
        events.append(
          ROOM_ID,
          { op: 'delete_feature', payload: { featureId: ROOM_ID } },
          undefined,
          request
        ),
    ],
  ])('cannot %s', async (_action, run) => {
    await expect(run()).rejects.toMatchObject({ status: 423 })
  })

  test('can sign in, see that it is banned and sign out', async () => {
    jest.spyOn(accounts, 'login').mockResolvedValue(banned)
    jest.spyOn(accounts, 'startSession').mockResolvedValue('token')
    const endSession = jest.spyOn(accounts, 'endSession').mockResolvedValue()
    const credentials = { email: banned.email, password: 'password-lunga' }
    await expect(
      account.login(credentials, request, response)
    ).resolves.toMatchObject({ isBanned: true })
    await expect(account.current(request)).resolves.toMatchObject({
      account: { isBanned: true },
    })
    await account.logout(request, response)
    expect(endSession).toHaveBeenCalled()
  })
})
