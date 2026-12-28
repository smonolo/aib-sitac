import { NotFoundException } from '@nestjs/common'
import type { Request } from 'express'
import type { AccountsService } from '../src/accounts/accounts.service'
import { AdminController } from '../src/admin/admin.controller'
import type { AdminService } from '../src/admin/admin.service'
import { sendTestAlert } from '../src/common/abuse-alerts'
import type { IncidentsService } from '../src/incidents/incidents.service'

jest.mock('../src/common/abuse-alerts')

describe('sending a test alert', () => {
  const requireAdmin = jest.fn()
  const controller = new AdminController(
    { requireAdmin } as unknown as AccountsService,
    {} as IncidentsService,
    {} as AdminService
  )
  const send = (body: unknown) =>
    controller.testAlert(body, {
      headers: {},
      socket: { remoteAddress: '203.0.113.60' },
    } as unknown as Request)

  beforeEach(() => {
    jest.clearAllMocks()
    requireAdmin.mockResolvedValue({ id: 'admin-1' })
    jest.mocked(sendTestAlert).mockResolvedValue('sent')
  })

  test('looks missing to everyone else', async () => {
    requireAdmin.mockRejectedValueOnce(new NotFoundException('Not found'))
    await expect(send({ kind: 'roomBurst' })).rejects.toThrow(NotFoundException)
    expect(sendTestAlert).not.toHaveBeenCalled()
  })

  test.each([{}, { kind: 'other' }, { kind: 'roomBurst', title: 'x' }])(
    'refuses %j',
    async body => {
      await expect(send(body)).rejects.toThrow('Invalid input')
      expect(sendTestAlert).not.toHaveBeenCalled()
    }
  )

  test('uses the account of the admin, and is limited', async () => {
    expect(await send({ kind: 'roomBurst' })).toEqual({ result: 'sent' })
    expect(sendTestAlert).toHaveBeenCalledWith('roomBurst', 'admin-1')
    for (let i = 0; i < 11; i += 1) await send({ kind: 'roomBurst' })
    await expect(send({ kind: 'roomBurst' })).rejects.toMatchObject({
      status: 429,
    })
  })
})
