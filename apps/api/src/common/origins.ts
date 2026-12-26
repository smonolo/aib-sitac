import { ForbiddenException } from '@nestjs/common'
import type { Request } from 'express'

export const WEB_ORIGIN = 'https://sitac.aib.smnl.dev'

export const CORS_ORIGINS = [
  'https://aib-sitac.smnl.dev',
  WEB_ORIGIN,
  'http://localhost:3000',
  'http://127.0.0.1:3000',
] as const

export function assertTrustedOrigin(req: Request): void {
  const origin = req.headers.origin
  if (!CORS_ORIGINS.some(allowed => allowed === origin)) {
    throw new ForbiddenException('Untrusted origin')
  }
}
