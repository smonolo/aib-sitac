import type { Request } from 'express'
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
    expect(isAdmin({ email: '', emailVerifiedAt: verified })).toBe(false)
    process.env.ADMIN_EMAILS = ' , '
    expect(isAdmin({ email: '', emailVerifiedAt: verified })).toBe(false)
  })

  test('needs both a listed and a verified email', () => {
    process.env.ADMIN_EMAILS = 'altro@example.com, Capo@Example.com'
    const email = 'capo@example.com'
    expect(isAdmin({ email, emailVerifiedAt: verified })).toBe(true)
    expect(isAdmin({ email, emailVerifiedAt: null })).toBe(false)
    expect(isAdmin({ email: 'x@example.com', emailVerifiedAt: verified })).toBe(
      false
    )
  })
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
    expect(
      readSessionCookie(request('POST', 'https://sitac.aib.smnl.dev'))
    ).toBe('token')
    for (const origin of [undefined, 'null', 'https://evil.smnl.dev']) {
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
