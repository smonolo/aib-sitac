import { createHash, randomBytes, timingSafeEqual } from 'node:crypto'

function digest(ownerKey: string): Buffer {
  return createHash('sha256').update(ownerKey).digest()
}

export function createOwnerKey(): { ownerKey: string; ownerKeyHash: string } {
  const ownerKey = randomBytes(32).toString('base64url')
  return { ownerKey, ownerKeyHash: digest(ownerKey).toString('hex') }
}

export function matchesOwnerKey(
  ownerKey: string | string[] | undefined,
  ownerKeyHash: string | null
): boolean {
  if (typeof ownerKey !== 'string' || !ownerKey || !ownerKeyHash) return false
  const expected = Buffer.from(ownerKeyHash, 'hex')
  const actual = digest(ownerKey)
  return expected.length === actual.length && timingSafeEqual(actual, expected)
}
