import { createHash } from 'node:crypto'
import type { Request, Response } from 'express'
import { AccountsController } from '../src/accounts/accounts.controller'
import { AccountsService } from '../src/accounts/accounts.service'
import { hashAccountPassword } from '../src/common/security'
import { getDb, type UserRow } from '../src/db/index'
import type { IncidentsService } from '../src/incidents/incidents.service'

jest.mock('../src/db/index', () => ({
  ...jest.requireActual('../src/db/index'),
  getDb: jest.fn(),
}))

const ORIGIN = 'https://sitac.openaib.io'
const now = new Date()
const user: UserRow = {
  id: 'u1',
  email: 'mara@example.com',
  fullName: 'Mara Rossi',
  passwordHash: 'hash',
  googleId: null,
  emailVerifiedAt: null,
  lastLoginAt: now,
  createdAt: now,
  bannedAt: null,
}
const validClaims = {
  iss: 'https://accounts.google.com',
  aud: 'client',
  exp: Math.floor(Date.now() / 1_000) + 600,
  sub: 'g1',
  email: 'mara@example.com',
  email_verified: true,
  name: 'Mara Rossi',
}

let visitor = 0
let cookie = ''
const response = {
  cookie: jest.fn((name: string, value: string) => {
    if (name === 'aib_sitac_google') cookie = `${name}=${value}`
  }),
  clearCookie: jest.fn(),
} as unknown as Response

function request(origin = ORIGIN): Request {
  return {
    method: 'POST',
    headers: { origin, cookie },
    socket: { remoteAddress: `203.0.113.${visitor}` },
  } as unknown as Request
}

const accounts = new AccountsService()
const controller = new AccountsController(accounts, {} as IncidentsService)
const fetchMock = jest.fn()

function googleAnswers(claims: object, status = 200) {
  const payload = Buffer.from(JSON.stringify(claims)).toString('base64url')
  fetchMock.mockResolvedValue({
    ok: status < 400,
    status,
    json: () => Promise.resolve({ id_token: `h.${payload}.s`, error: 'x' }),
  })
}

function start(): URL {
  return new URL(controller.startGoogle(request(), response).url)
}

function finish(state: string) {
  return controller.finishGoogle({ code: 'c1', state }, request(), response)
}

describe('Google sign-in', () => {
  const login = jest.spyOn(accounts, 'loginWithGoogle')
  const findByEmail = jest.spyOn(accounts, 'findByEmail')
  const register = jest.spyOn(accounts, 'registerWithGoogle')
  const connect = jest.spyOn(accounts, 'connectGoogle')

  beforeEach(() => {
    jest.clearAllMocks()
    visitor += 1
    cookie = ''
    process.env.GOOGLE_CLIENT_ID = 'client'
    process.env.GOOGLE_CLIENT_SECRET = 'secret'
    global.fetch = fetchMock
    googleAnswers(validClaims)
    jest.spyOn(console, 'error').mockImplementation(() => {})
    jest.spyOn(accounts, 'assertCanRegister').mockResolvedValue()
    jest.spyOn(accounts, 'startSession').mockResolvedValue('token')
    login.mockResolvedValue(null)
    findByEmail.mockResolvedValue(null)
    register.mockResolvedValue({ ...user, passwordHash: null, googleId: 'g1' })
    connect.mockResolvedValue({ ...user, googleId: 'g1' })
  })

  afterAll(() => {
    delete process.env.GOOGLE_CLIENT_ID
    delete process.env.GOOGLE_CLIENT_SECRET
  })

  test('is off without credentials', () => {
    delete process.env.GOOGLE_CLIENT_SECRET
    expect(controller.googleStatus(request())).toEqual({ enabled: false })
    expect(start).toThrow('Google sign-in is off')
  })

  test('starts only from the app, and returns to it', () => {
    expect(() =>
      controller.startGoogle(request('https://evil.example'), response)
    ).toThrow('Untrusted origin')
    const url = start()
    expect(url.origin).toBe('https://accounts.google.com')
    expect(url.searchParams.get('redirect_uri')).toBe(`${ORIGIN}/login/google`)
    expect(url.href).not.toContain(cookie.split('=')[1])
  })

  test('creates an account, proving the code was asked for here', async () => {
    const url = start()
    await expect(finish(url.searchParams.get('state')!)).resolves.toMatchObject(
      { account: { hasPassword: false, hasGoogle: true } }
    )
    expect(register).toHaveBeenCalledWith({
      googleId: 'g1',
      email: 'mara@example.com',
      fullName: 'Mara Rossi',
    })
    const sent = fetchMock.mock.calls[0][1].body as URLSearchParams
    expect(
      createHash('sha256')
        .update(sent.get('code_verifier')!)
        .digest('base64url')
    ).toBe(url.searchParams.get('code_challenge'))
  })

  test('signs in to a connected account, whatever its email', async () => {
    login.mockResolvedValue({ ...user, googleId: 'g1' })
    await expect(
      finish(start().searchParams.get('state')!)
    ).resolves.toMatchObject({ account: { id: 'u1' } })
    expect(findByEmail).not.toHaveBeenCalled()
    expect(register).not.toHaveBeenCalled()
  })

  test('never opens an existing account from its email alone', async () => {
    findByEmail.mockResolvedValue({ ...user, emailVerifiedAt: now })
    const startSession = jest.spyOn(accounts, 'startSession')
    await expect(finish(start().searchParams.get('state')!)).resolves.toEqual({
      account: null,
      email: 'mara@example.com',
    })
    expect(startSession).not.toHaveBeenCalled()
    await controller.connectGoogle({ password: 'giusta' }, request(), response)
    expect(connect).toHaveBeenCalledWith(
      expect.objectContaining({ googleId: 'g1' }),
      'giusta'
    )
    await expect(
      controller.connectGoogle({ password: 'giusta' }, request(), response)
    ).rejects.toThrow('Google sign-in expired')
  })

  test('refuses an answer meant for another browser', async () => {
    const state = start().searchParams.get('state')!
    start()
    await expect(finish(state)).rejects.toThrow('Google sign-in expired')
    cookie = ''
    await expect(finish(state)).rejects.toThrow('Google sign-in expired')
    expect(fetchMock).not.toHaveBeenCalled()
  })

  test.each([
    ['an unverified email', { email_verified: false }],
    ['another app', { aud: 'other' }],
    ['another issuer', { iss: 'https://evil.example' }],
    ['an expired token', { exp: 1 }],
    ['no identity', { sub: undefined }],
  ])('refuses %s', async (_case, wrong) => {
    googleAnswers({ ...validClaims, ...wrong })
    await expect(finish(start().searchParams.get('state')!)).rejects.toThrow(
      'Google sign-in expired'
    )
    expect(login).not.toHaveBeenCalled()
  })

  test('tells a refused code from Google being down', async () => {
    googleAnswers({}, 400)
    await expect(finish(start().searchParams.get('state')!)).rejects.toThrow(
      'Google sign-in expired'
    )
    fetchMock.mockRejectedValue(new Error('offline'))
    await expect(finish(start().searchParams.get('state')!)).rejects.toThrow(
      'Google is not answering'
    )
  })

  test('a missing name is left empty', async () => {
    googleAnswers({ ...validClaims, name: undefined })
    await finish(start().searchParams.get('state')!)
    expect(register).toHaveBeenCalledWith(
      expect.objectContaining({ fullName: null })
    )
  })
})

describe('accounts without a password', () => {
  const googleOnly = { ...user, passwordHash: null, googleId: 'g1' }

  test('are deleted after typing their email', async () => {
    await expect(
      accounts.assertCanDelete(googleOnly, { email: 'Mara@Example.com' })
    ).resolves.toBeUndefined()
    for (const proof of [{}, { email: 'x@example.com' }, { password: 'x' }]) {
      await expect(accounts.assertCanDelete(googleOnly, proof)).rejects.toThrow(
        'Wrong email'
      )
    }
  })

  test('an account with a password still needs it', async () => {
    await expect(
      accounts.assertCanDelete(user, { email: user.email })
    ).rejects.toThrow('Wrong password')
  })
})

describe('connecting Google to an existing account', () => {
  const identity = { googleId: 'g1', email: user.email, fullName: null }
  const set = jest.fn()

  async function connect(password: string, changes: Partial<UserRow> = {}) {
    const stored = {
      ...user,
      passwordHash: await hashAccountPassword('giusta'),
      ...changes,
    }
    const service = new AccountsService()
    jest.spyOn(service, 'findByEmail').mockResolvedValue(stored)
    set.mockReturnValue({
      where: () => ({ returning: () => Promise.resolve([stored]) }),
    })
    jest.mocked(getDb).mockReturnValue({ update: () => ({ set }) } as never)
    return service.connectGoogle(identity, password)
  }

  beforeEach(() => set.mockReset())

  test('needs the password of the account', async () => {
    await expect(connect('sbagliata')).rejects.toThrow('Wrong password')
    await expect(connect('giusta', { passwordHash: null })).rejects.toThrow(
      'Wrong password'
    )
    expect(set).not.toHaveBeenCalled()
    await connect('giusta')
    expect(set).toHaveBeenCalledWith(
      expect.objectContaining({ googleId: 'g1' })
    )
  })

  test('is refused to a banned account', async () => {
    await expect(connect('giusta', { bannedAt: now })).rejects.toMatchObject({
      status: 423,
    })
    expect(set).not.toHaveBeenCalled()
  })
})
