import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'

export function secretDigest(secret: string): string {
  return createHash('sha256').update(secret).digest('hex')
}

export function createSecret(): { secret: string; hash: string } {
  const secret = randomBytes(32).toString('base64url')
  return { secret, hash: secretDigest(secret) }
}

export function matchesSecret(
  secret: string | string[] | undefined,
  hash: string | null
): boolean {
  if (typeof secret !== 'string' || !secret || !hash) return false
  const expected = Buffer.from(hash, 'hex')
  const actual = Buffer.from(secretDigest(secret), 'hex')
  return expected.length === actual.length && timingSafeEqual(actual, expected)
}
