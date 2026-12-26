import { UnauthorizedException } from '@nestjs/common'
import type { Request } from 'express'
import type { AccountsService } from '../src/accounts/accounts.service'
import { EventsController } from '../src/events/events.controller'
import type { EventsService } from '../src/events/events.service'
import { IncidentsController } from '../src/incidents/incidents.controller'
import type { IncidentsService } from '../src/incidents/incidents.service'

const ROOM_ID = '550e8400-e29b-41d4-a716-446655440000'
const req = { headers: {}, socket: { remoteAddress: '203.0.113.9' } }
const request = req as unknown as Request

function signedInAs(user: { id: string; fullName: string | null } | null) {
  return {
    currentUser: () => Promise.resolve(user),
    requireUser: () =>
      user
        ? Promise.resolve(user)
        : Promise.reject(new UnauthorizedException('Sign in required')),
  } as unknown as AccountsService
}

describe('creating and managing rooms', () => {
  const service = {
    assertCanCreate: jest.fn(),
    create: jest.fn(),
    update: jest.fn(),
  }
  const controller = (accounts: AccountsService) =>
    new IncidentsController(service as unknown as IncidentsService, accounts)

  beforeEach(() => jest.clearAllMocks())

  test('needs an account', async () => {
    const guest = controller(signedInAs(null))
    await expect(guest.create({ title: 'Bosco' }, request)).rejects.toThrow(
      UnauthorizedException
    )
    await expect(
      guest.update(ROOM_ID, { title: 'Bosco' }, request)
    ).rejects.toThrow(UnauthorizedException)
    expect(service.create).not.toHaveBeenCalled()
    expect(service.update).not.toHaveBeenCalled()
  })

  test('assigns the room to the signed-in account', async () => {
    const user = { id: 'u1', fullName: 'Mara Rossi' }
    service.create.mockResolvedValue({ id: ROOM_ID })
    await controller(signedInAs(user)).create({ title: 'Bosco' }, request)
    expect(service.create).toHaveBeenCalledWith({ title: 'Bosco' }, user)
  })
})

describe('name on marks', () => {
  const append = jest.fn()
  const mark = {
    op: 'delete_feature',
    payload: { featureId: ROOM_ID },
    actorLabel: 'Sala',
  }
  const send = (accounts: AccountsService) =>
    new EventsController(
      { append } as unknown as EventsService,
      { assertAccess: jest.fn() } as unknown as IncidentsService,
      accounts
    ).append(ROOM_ID, mark, undefined, request)

  beforeEach(() => append.mockReset())

  test.each([
    [
      'the account name wins',
      { id: 'u1', fullName: 'Mara Rossi' },
      'Mara Rossi',
    ],
    ['guests choose their own', null, 'Sala'],
  ])('%s', async (_case, user, expected) => {
    await send(signedInAs(user))
    expect(append.mock.calls[0][2].actorLabel).toBe(expected)
  })
})
