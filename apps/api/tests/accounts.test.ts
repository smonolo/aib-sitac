import type { Request } from 'express'
import { accountFromRow } from '../src/accounts/accounts.service'
import { isAdmin } from '../src/accounts/admin-emails'
import { readSessionCookie } from '../src/accounts/session-cookie'
import {
  hashAccountPassword,
  hashPassphrase,
  verifyPassphrase,
} from '../src/common/security'

describe('isAdmin', () => {
  const verified = new Date()

  afterEach(() => {
    delete process.env.ADMIN_EMAILS
  })

  test('nobody is an admin when the list is empty', () => {
    expect(
      isAdmin({ email: '', emailVerifiedAt: verified, bannedAt: null })
    ).toBe(false)
    process.env.ADMIN_EMAILS = ' , '
    expect(
      isAdmin({ email: '', emailVerifiedAt: verified, bannedAt: null })
    ).toBe(false)
  })

  test('needs both a listed and a verified email', () => {
    process.env.ADMIN_EMAILS = 'altro@example.com, Capo@Example.com'
    const email = 'capo@example.com'
    expect(isAdmin({ email, emailVerifiedAt: verified, bannedAt: null })).toBe(
      true
    )
    expect(isAdmin({ email, emailVerifiedAt: null, bannedAt: null })).toBe(
      false
    )
    expect(
      isAdmin({
        email: 'x@example.com',
        emailVerifiedAt: verified,
        bannedAt: null,
      })
    ).toBe(false)
  })
})

test('the app learns whether an account is an admin from the server', () => {
  process.env.ADMIN_EMAILS = 'capo@example.com'
  const row = {
    id: 'u1',
    email: 'capo@example.com',
    fullName: null,
    passwordHash: 'hash',
    googleId: null,
    emailVerifiedAt: new Date(),
    lastLoginAt: null,
    bannedAt: null,
    createdAt: new Date(),
  }
  expect(accountFromRow(row).isAdmin).toBe(true)
  expect(accountFromRow({ ...row, emailVerifiedAt: null }).isAdmin).toBe(false)
  delete process.env.ADMIN_EMAILS
})

test('a banned account is told so and loses admin access', () => {
  process.env.ADMIN_EMAILS = 'capo@example.com'
  const now = new Date()
  const row = {
    id: 'u1',
    email: 'capo@example.com',
    fullName: null,
    passwordHash: 'hash',
    googleId: null,
    emailVerifiedAt: now,
    lastLoginAt: null,
    createdAt: now,
    bannedAt: now,
  }
  expect(accountFromRow(row)).toMatchObject({ isAdmin: false, isBanned: true })
  delete process.env.ADMIN_EMAILS
})

describe('session cookie', () => {
  function request(method: string, origin?: string): Request {
    return {
      method,
      headers: { cookie: 'a=1; aib_sitac_session=token; b=2', origin },
    } as Request
  }

  test('is read on requests that change nothing', () => {
    expect(readSessionCookie(request('GET'))).toBe('token')
  })

  test('changes are accepted only from the app', () => {
    expect(readSessionCookie(request('POST', 'https://sitac.openaib.io'))).toBe(
      'token'
    )
    for (const origin of [undefined, 'null', 'https://evil.openaib.io']) {
      expect(() => readSessionCookie(request('DELETE', origin))).toThrow(
        'Untrusted origin'
      )
    }
  })
})

describe('stored passwords', () => {
  test('accounts use a stronger scheme than rooms', async () => {
    const account = await hashAccountPassword('una-password')
    const room = await hashPassphrase('una-password')
    expect(account).toMatch(/^scrypt-p5\$/)
    expect(room).toMatch(/^scrypt\$/)
    expect(await verifyPassphrase('una-password', account)).toBe(true)
    expect(await verifyPassphrase('un’altra', account)).toBe(false)
    expect(
      await verifyPassphrase('una-password', account.replace('-p5', ''))
    ).toBe(false)
  })
})
