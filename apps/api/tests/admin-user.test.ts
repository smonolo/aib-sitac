import { NotFoundException } from '@nestjs/common'
import type { Request } from 'express'
import { AccountsService } from '../src/accounts/accounts.service'
import { AdminController } from '../src/admin/admin.controller'
import type { AdminService } from '../src/admin/admin.service'
import { getDb, passwordLinks } from '../src/db/index'
import type { IncidentsService } from '../src/incidents/incidents.service'

jest.mock('../src/db/index', () => ({
  ...jest.requireActual('../src/db/index'),
  getDb: jest.fn(),
}))

const USER_ID = '550e8400-e29b-41d4-a716-446655440000'

describe('the admin endpoint', () => {
  const requireAdmin = jest.fn()
  const updateAsAdmin = jest.fn()
  const controller = new AdminController(
    { requireAdmin, updateAsAdmin } as unknown as AccountsService,
    {} as IncidentsService,
    {} as AdminService
  )
  const request = {
    headers: {},
    socket: { remoteAddress: '203.0.113.10' },
  } as unknown as Request

  beforeEach(() => jest.clearAllMocks())

  test('looks missing to everyone else', async () => {
    requireAdmin.mockRejectedValueOnce(new NotFoundException('Not found'))
    await expect(
      controller.updateUser(USER_ID, { fullName: 'Mara' }, request)
    ).rejects.toThrow(NotFoundException)
    expect(updateAsAdmin).not.toHaveBeenCalled()
  })

  test.each([
    { email: 'mara' },
    { email: null },
    { fullName: ' ' },
    { emailVerifiedAt: '2026-10-01' },
    { banned: 'yes' },
    { bannedAt: null },
  ])('refuses %j', async body => {
    await expect(controller.updateUser(USER_ID, body, request)).rejects.toThrow(
      'Invalid input'
    )
    expect(updateAsAdmin).not.toHaveBeenCalled()
  })
})

describe('changing an account as an admin', () => {
  const stored = {
    id: USER_ID,
    email: 'mara@example.com',
    fullName: 'Mara Rossi',
    emailVerifiedAt: new Date(),
    bannedAt: null,
  }
  const where = jest.fn()
  const set = jest.fn(() => ({ where: jest.fn() }))
  const remove = jest.fn(() => ({ where: jest.fn() }))
  const db = {
    select: () => ({ from: () => ({ where }) }),
    update: () => ({ set }),
    delete: remove,
    transaction: (run: (tx: unknown) => Promise<void>) => run(db),
  }
  const accounts = new AccountsService()

  beforeEach(() => {
    process.env.ADMIN_EMAILS = 'capo@example.com'
    jest.clearAllMocks()
    where.mockReset().mockResolvedValue([])
    jest.mocked(getDb).mockReturnValue(db as never)
  })

  afterEach(() => {
    delete process.env.ADMIN_EMAILS
  })

  test('a new email is unverified and cancels password links', async () => {
    where.mockResolvedValueOnce([stored])
    await accounts.updateAsAdmin(USER_ID, { email: 'Nuova@Example.com' })
    expect(remove).toHaveBeenCalledWith(passwordLinks)
    expect(set).toHaveBeenCalledWith({
      email: 'nuova@example.com',
      fullName: 'Mara Rossi',
      emailVerifiedAt: null,
    })
  })

  test('a new name leaves the email verified', async () => {
    where.mockResolvedValueOnce([stored])
    await accounts.updateAsAdmin(USER_ID, {
      email: 'MARA@example.com',
      fullName: 'Mara Bianchi',
    })
    expect(remove).not.toHaveBeenCalled()
    expect(set).toHaveBeenCalledWith({ fullName: 'Mara Bianchi' })
  })

  test('refuses an email in use, reserved, or of an admin', async () => {
    where.mockResolvedValueOnce([stored]).mockResolvedValueOnce([{ id: 'u2' }])
    await expect(
      accounts.updateAsAdmin(USER_ID, { email: 'altro@example.com' })
    ).rejects.toThrow('Email not available')
    where.mockResolvedValueOnce([stored])
    await expect(
      accounts.updateAsAdmin(USER_ID, { email: 'capo@example.com' })
    ).rejects.toThrow('Email not available')
    where.mockResolvedValueOnce([{ ...stored, email: 'capo@example.com' }])
    await expect(
      accounts.updateAsAdmin(USER_ID, { email: 'altro@example.com' })
    ).rejects.toThrow('The email of an admin cannot be changed')
    expect(set).not.toHaveBeenCalled()
  })

  test('a ban cancels password links and can be lifted', async () => {
    where.mockResolvedValueOnce([stored])
    await accounts.updateAsAdmin(USER_ID, { banned: true })
    expect(remove).toHaveBeenCalledWith(passwordLinks)
    expect(set).toHaveBeenLastCalledWith({
      fullName: 'Mara Rossi',
      bannedAt: expect.any(Date),
    })
    where.mockResolvedValueOnce([{ ...stored, bannedAt: new Date() }])
    await accounts.updateAsAdmin(USER_ID, { banned: false })
    expect(remove).toHaveBeenCalledTimes(1)
    expect(set).toHaveBeenLastCalledWith({
      fullName: 'Mara Rossi',
      bannedAt: null,
    })
  })

  test('an admin cannot be banned', async () => {
    where.mockResolvedValueOnce([{ ...stored, email: 'capo@example.com' }])
    await expect(
      accounts.updateAsAdmin(USER_ID, { banned: true })
    ).rejects.toThrow('An admin cannot be banned')
    expect(set).not.toHaveBeenCalled()
  })

  test('an unknown account is not found', async () => {
    await expect(
      accounts.updateAsAdmin(USER_ID, { fullName: 'Mara' })
    ).rejects.toThrow(NotFoundException)
  })
})
