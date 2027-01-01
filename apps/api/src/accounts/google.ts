import { createHash } from 'node:crypto'
import { NotFoundException, ServiceUnavailableException } from '@nestjs/common'
import type { Request, Response } from 'express'
import { z } from 'zod'
import { createSecret, matchesSecret, secretDigest } from '../common/secrets'
import { emailSchema, fullNameSchema } from '../common/validation'
import { cookieOptions, readCookie } from './session-cookie'

const AUTHORIZE_URL = 'https://accounts.google.com/o/oauth2/v2/auth'
const TOKEN_URL = 'https://oauth2.googleapis.com/token'
const ISSUERS = ['https://accounts.google.com', 'accounts.google.com']
const CALLBACK_PATH = '/login/google'
const COOKIE_NAME = 'aib_sitac_google'
const ATTEMPT_MS = 10 * 60_000
const REQUEST_TIMEOUT_MS = 10_000

export type GoogleIdentity = {
  googleId: string
  email: string
  fullName: string | null
}

const tokenSchema = z.object({ id_token: z.string() })
const claimsSchema = z.object({
  iss: z.enum(ISSUERS),
  aud: z.string(),
  exp: z.number(),
  sub: z.string().min(1).max(255),
  email: emailSchema,
  email_verified: z.literal(true),
  name: fullNameSchema.nullable().catch(null),
})

const waitingForPassword = new Map<
  string,
  { identity: GoogleIdentity; expiresAt: number }
>()

function credentials(): { clientId: string; clientSecret: string } | null {
  const clientId = process.env.GOOGLE_CLIENT_ID?.trim()
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim()
  return clientId && clientSecret ? { clientId, clientSecret } : null
}

function requireCredentials() {
  const found = credentials()
  if (!found) throw new ServiceUnavailableException('Google sign-in is off')
  return found
}

function signInExpired(): NotFoundException {
  return new NotFoundException('Google sign-in expired')
}

function callbackUrl(req: Request): string {
  return `${req.headers.origin}${CALLBACK_PATH}`
}

export function canUseGoogle(): boolean {
  return credentials() !== null
}

export function startGoogleSignIn(req: Request, res: Response): string {
  const { clientId } = requireCredentials()
  const { secret, hash } = createSecret()
  res.cookie(COOKIE_NAME, secret, {
    ...cookieOptions(req),
    maxAge: ATTEMPT_MS,
  })
  const url = new URL(AUTHORIZE_URL)
  url.search = new URLSearchParams({
    client_id: clientId,
    redirect_uri: callbackUrl(req),
    response_type: 'code',
    scope: 'openid email profile',
    state: hash,
    code_challenge: createHash('sha256').update(secret).digest('base64url'),
    code_challenge_method: 'S256',
    prompt: 'select_account',
  }).toString()
  return url.href
}

export async function readGoogleIdentity(
  req: Request,
  input: { code: string; state: string }
): Promise<GoogleIdentity> {
  const { clientId, clientSecret } = requireCredentials()
  const secret = readCookie(req, COOKIE_NAME)
  if (!secret || !matchesSecret(secret, input.state)) throw signInExpired()
  const response = await fetch(TOKEN_URL, {
    method: 'POST',
    body: new URLSearchParams({
      grant_type: 'authorization_code',
      code: input.code,
      code_verifier: secret,
      redirect_uri: callbackUrl(req),
      client_id: clientId,
      client_secret: clientSecret,
    }),
    redirect: 'error',
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  }).catch(() => null)
  if (!response || response.status >= 500) {
    throw new ServiceUnavailableException('Google is not answering')
  }
  const body: unknown = await response.json().catch(() => null)
  if (!response.ok) {
    const reason = z.object({ error: z.string() }).safeParse(body)
    console.error(
      `Google sign-in refused: ${reason.data?.error ?? response.status}`
    )
    throw signInExpired()
  }
  return identityFromToken(body, clientId)
}

function identityFromToken(body: unknown, clientId: string): GoogleIdentity {
  const token = tokenSchema.safeParse(body)
  const claims = claimsSchema.safeParse(
    token.success ? tokenPayload(token.data.id_token) : null
  )
  if (
    !claims.success ||
    claims.data.aud !== clientId ||
    claims.data.exp * 1_000 <= Date.now()
  ) {
    throw signInExpired()
  }
  const { sub, email, name } = claims.data
  return { googleId: sub, email, fullName: name }
}

function tokenPayload(token: string): unknown {
  try {
    const payload = token.split('.')[1] ?? ''
    return JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'))
  } catch {
    return null
  }
}

export function waitForPassword(req: Request, identity: GoogleIdentity): void {
  const now = Date.now()
  for (const [key, { expiresAt }] of waitingForPassword) {
    if (expiresAt <= now) waitingForPassword.delete(key)
  }
  const secret = readCookie(req, COOKIE_NAME)
  if (!secret) throw signInExpired()
  waitingForPassword.set(secretDigest(secret), {
    identity,
    expiresAt: now + ATTEMPT_MS,
  })
}

export function identityWaitingForPassword(req: Request): GoogleIdentity {
  const secret = readCookie(req, COOKIE_NAME)
  const waiting = secret && waitingForPassword.get(secretDigest(secret))
  if (!waiting || waiting.expiresAt <= Date.now()) throw signInExpired()
  return waiting.identity
}

export function endGoogleSignIn(req: Request, res: Response): void {
  const secret = readCookie(req, COOKIE_NAME)
  if (secret) waitingForPassword.delete(secretDigest(secret))
  res.clearCookie(COOKIE_NAME, cookieOptions(req))
}
