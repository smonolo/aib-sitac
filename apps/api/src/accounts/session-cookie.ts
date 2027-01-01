import type { Request, Response } from 'express'
import { assertTrustedOrigin } from '../common/origins'

export const SESSION_DAYS = 30
const COOKIE_NAME = 'aib_sitac_session'
const SAFE_METHODS = ['GET', 'HEAD', 'OPTIONS']

export function cookieOptions(req: Request) {
  return {
    httpOnly: true,
    sameSite: 'lax',
    path: '/api',
    secure: Boolean(req.headers.origin?.startsWith('https://')),
  } as const
}

export function readCookie(req: Request, name: string): string | undefined {
  const prefix = `${name}=`
  return (req.headers.cookie ?? '')
    .split(';')
    .map(part => part.trim())
    .find(part => part.startsWith(prefix))
    ?.slice(prefix.length)
}

export function readSessionCookie(req: Request): string | null {
  const token = readCookie(req, COOKIE_NAME)
  if (!token) return null
  if (!SAFE_METHODS.includes(req.method)) assertTrustedOrigin(req)
  return token
}

export function writeSessionCookie(
  req: Request,
  res: Response,
  token: string
): void {
  res.cookie(COOKIE_NAME, token, {
    ...cookieOptions(req),
    maxAge: SESSION_DAYS * 24 * 60 * 60_000,
  })
}

export function clearSessionCookie(req: Request, res: Response): void {
  res.clearCookie(COOKIE_NAME, cookieOptions(req))
}
