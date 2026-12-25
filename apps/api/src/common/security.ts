import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
  HttpStatus,
} from '@nestjs/common'
import type { NextFunction, Request, Response } from 'express'
import {
  createHmac,
  randomBytes,
  scrypt as scryptCb,
  timingSafeEqual,
  type ScryptOptions,
} from 'node:crypto'
import { promisify } from 'node:util'

const scrypt = promisify<string, string, number, ScryptOptions, Buffer>(
  scryptCb
)

export function securityHeadersMiddleware(
  _req: Request,
  res: Response,
  next: NextFunction
) {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('X-Frame-Options', 'DENY')
  res.setHeader(
    'Content-Security-Policy',
    "default-src 'none'; frame-ancestors 'none'"
  )
  res.setHeader('Strict-Transport-Security', 'max-age=31536000')
  res.setHeader('Referrer-Policy', 'no-referrer')
  res.setHeader('X-XSS-Protection', '0')
  res.setHeader('Cache-Control', 'no-store')
  res.setHeader('Cross-Origin-Resource-Policy', 'same-site')
  res.setHeader(
    'Permissions-Policy',
    'camera=(), microphone=(), geolocation=(), payment=()'
  )
  next()
}

function requestErrorStatus(exception: unknown): number | null {
  if (!(exception instanceof Error) || !('status' in exception)) return null
  const { status } = exception
  return typeof status === 'number' && status >= 400 && status < 500
    ? status
    : null
}

@Catch()
export class GlobalExceptionFilter implements ExceptionFilter {
  catch(exception: unknown, host: ArgumentsHost) {
    const ctx = host.switchToHttp()
    const res = ctx.getResponse<Response>()

    if (exception instanceof HttpException) {
      const status = exception.getStatus()
      const body = exception.getResponse()
      res
        .status(status)
        .json(
          typeof body === 'string'
            ? { statusCode: status, message: body }
            : body
        )
      return
    }

    const clientError = requestErrorStatus(exception)
    if (clientError) {
      res
        .status(clientError)
        .json({ statusCode: clientError, message: 'Invalid request' })
      return
    }

    console.error(exception)
    res.status(HttpStatus.INTERNAL_SERVER_ERROR).json({
      statusCode: HttpStatus.INTERNAL_SERVER_ERROR,
      message: 'Internal server error',
    })
  }
}

export function tooManyRequests(): HttpException {
  return new HttpException('Too many requests', HttpStatus.TOO_MANY_REQUESTS)
}

const SCRYPT_KEYLEN = 64
const SCRYPT_PARALLELIZATION = { scrypt: 1, 'scrypt-p5': 5 } as const
type ScryptScheme = keyof typeof SCRYPT_PARALLELIZATION
const SCRYPT_MAX_INFLIGHT = 8
let scryptInflight = 0

async function withScryptSlot<T>(fn: () => Promise<T>): Promise<T> {
  if (scryptInflight >= SCRYPT_MAX_INFLIGHT) {
    throw tooManyRequests()
  }
  scryptInflight += 1
  try {
    return await fn()
  } finally {
    scryptInflight -= 1
  }
}

export const PASSPHRASE_MIN_LENGTH = 4
export const PASSPHRASE_MAX_LENGTH = 200

export function normalizePassphraseHeader(
  value: string | string[] | undefined
): string | undefined {
  if (value == null) return undefined
  const raw = Array.isArray(value) ? value[0] : value
  if (typeof raw !== 'string' || raw.length === 0) return undefined
  if (raw.length > PASSPHRASE_MAX_LENGTH) {
    return 'x'.repeat(PASSPHRASE_MAX_LENGTH + 1)
  }
  return raw
}

async function hashSecret(
  secret: string,
  scheme: ScryptScheme
): Promise<string> {
  return withScryptSlot(async () => {
    const salt = randomBytes(16).toString('hex')
    const hash = await scrypt(secret, salt, SCRYPT_KEYLEN, {
      p: SCRYPT_PARALLELIZATION[scheme],
    })
    return `${scheme}$${salt}$${hash.toString('hex')}`
  })
}

export function hashPassphrase(passphrase: string): Promise<string> {
  return hashSecret(passphrase, 'scrypt')
}

export function hashAccountPassword(password: string): Promise<string> {
  return hashSecret(password, 'scrypt-p5')
}

function isScryptScheme(value: string | undefined): value is ScryptScheme {
  return value !== undefined && Object.hasOwn(SCRYPT_PARALLELIZATION, value)
}

export async function verifyPassphrase(
  passphrase: string,
  stored: string
): Promise<boolean> {
  if (passphrase.length === 0 || passphrase.length > PASSPHRASE_MAX_LENGTH) {
    return false
  }
  const [scheme, salt, expected, ...extra] = stored.split('$')
  if (!isScryptScheme(scheme) || !salt || !expected || extra.length > 0) {
    return false
  }
  return withScryptSlot(async () => {
    const actual = await scrypt(passphrase, salt, SCRYPT_KEYLEN, {
      p: SCRYPT_PARALLELIZATION[scheme],
    })
    const expectedBuf = Buffer.from(expected, 'hex')
    if (expectedBuf.length !== actual.length) return false
    return timingSafeEqual(actual, expectedBuf)
  })
}

const VERIFIED_PASSPHRASES_MAX = 5_000
const verifiedPassphrasesKey = randomBytes(32)
const verifiedPassphrases = new Set<string>()

function passphraseFingerprint(passphrase: string, stored: string): string {
  return createHmac('sha256', verifiedPassphrasesKey)
    .update(`${stored}\0${passphrase}`)
    .digest('base64')
}

export function isVerifiedPassphrase(
  passphrase: string,
  stored: string
): boolean {
  return verifiedPassphrases.has(passphraseFingerprint(passphrase, stored))
}

export function rememberVerifiedPassphrase(
  passphrase: string,
  stored: string
): void {
  if (verifiedPassphrases.size >= VERIFIED_PASSPHRASES_MAX) {
    const [oldest] = verifiedPassphrases
    if (oldest) verifiedPassphrases.delete(oldest)
  }
  verifiedPassphrases.add(passphraseFingerprint(passphrase, stored))
}

export class RateLimiter {
  private readonly hits = new Map<string, number[]>()
  private lastPrunedAt = 0

  constructor(
    private readonly limit: number,
    private readonly windowMs: number
  ) {}

  check(key: string): boolean {
    const now = Date.now()
    const windowStart = now - this.windowMs
    const prev = this.hits.get(key)
    const recent = prev ? prev.filter(t => t >= windowStart) : []
    if (recent.length >= this.limit) {
      this.hits.set(key, recent)
      return false
    }
    recent.push(now)
    this.hits.set(key, recent)
    if (now - this.lastPrunedAt > 60_000) {
      this.lastPrunedAt = now
      this.prune(windowStart)
    }
    return true
  }

  isExhausted(key: string): boolean {
    const windowStart = Date.now() - this.windowMs
    const recent = this.hits.get(key)?.filter(t => t >= windowStart) ?? []
    return recent.length >= this.limit
  }

  private prune(windowStart: number) {
    for (const [key, times] of this.hits) {
      const recent = times.filter(t => t >= windowStart)
      if (recent.length === 0) this.hits.delete(key)
      else this.hits.set(key, recent)
    }
  }
}

export class ConnectionTracker {
  private readonly counts = new Map<string, number>()

  constructor(private readonly maxPerKey: number) {}

  tryAcquire(key: string): boolean {
    const current = this.counts.get(key) ?? 0
    if (current >= this.maxPerKey) return false
    this.counts.set(key, current + 1)
    return true
  }

  release(key: string): void {
    const current = this.counts.get(key) ?? 0
    if (current <= 1) this.counts.delete(key)
    else this.counts.set(key, current - 1)
  }
}

export const passphraseVerifyLimiter = new RateLimiter(60, 60_000)
export const passphraseAttemptLimiter = new RateLimiter(30, 15 * 60_000)
