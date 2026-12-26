import { NotFoundException } from '@nestjs/common'
import type { Request } from 'express'
import type { AccountsService } from '../src/accounts/accounts.service'
import { AdminController } from '../src/admin/admin.controller'
import type { AdminService } from '../src/admin/admin.service'
import type { IncidentsService } from '../src/incidents/incidents.service'

const ROOM_ID = '550e8400-e29b-41d4-a716-446655440000'
const request = {
  headers: {},
  socket: { remoteAddress: '203.0.113.9' },
} as unknown as Request

describe('editing a room as an admin', () => {
  const requireAdmin = jest.fn()
  const requireIdByEmail = jest.fn()
  const updateAsAdmin = jest.fn()
  const controller = new AdminController(
    { requireAdmin, requireIdByEmail } as unknown as AccountsService,
    { updateAsAdmin } as unknown as IncidentsService,
    {} as AdminService
  )

  beforeEach(() => {
    jest.resetAllMocks()
    requireIdByEmail.mockResolvedValue('u2')
  })

  test('looks missing to everyone else', async () => {
    requireAdmin.mockRejectedValue(new NotFoundException('Not found'))
    await expect(
      controller.updateIncident(ROOM_ID, { title: 'Bosco' }, request)
    ).rejects.toThrow(NotFoundException)
    expect(updateAsAdmin).not.toHaveBeenCalled()
  })

  test('connects the account with the given email', async () => {
    await controller.updateIncident(
      ROOM_ID,
      { title: 'Bosco', ownerEmail: 'sala@example.com' },
      request
    )
    expect(requireIdByEmail).toHaveBeenCalledWith('sala@example.com')
    expect(updateAsAdmin).toHaveBeenCalledWith(ROOM_ID, {
      title: 'Bosco',
      ownerId: 'u2',
    })
  })

  test.each([
    [{ ownerEmail: null }, null],
    [{ passphrase: null }, undefined],
  ])('%j sets the owner to %s', async (body, ownerId) => {
    await controller.updateIncident(ROOM_ID, body, request)
    expect(requireIdByEmail).not.toHaveBeenCalled()
    expect(updateAsAdmin.mock.calls[0][1].ownerId).toBe(ownerId)
  })

  test.each([
    { passphrase: 'abc' },
    { ownerEmail: 'sala' },
    { ownerId: 'u2' },
    { title: '' },
  ])('refuses %j', async body => {
    await expect(
      controller.updateIncident(ROOM_ID, body, request)
    ).rejects.toThrow('Invalid input')
    expect(updateAsAdmin).not.toHaveBeenCalled()
  })
})
