import { StorageGuard } from '../src/common/capacity'
import { createOwnerKey, matchesOwnerKey } from '../src/common/owner-key'

describe('StorageGuard', () => {
  test('measures once and counts what is written afterwards', async () => {
    const measure = jest.fn(async () => 1_000)
    const guard = new StorageGuard(measure)
    await Promise.all([guard.assertBelow(1_500), guard.assertBelow(1_500)])
    guard.recordEvent({ note: 'x'.repeat(500) })
    await expect(guard.assertBelow(1_500)).rejects.toMatchObject({
      status: 503,
    })
    expect(measure).toHaveBeenCalledTimes(1)
  })
})

describe('owner key', () => {
  test('matches only the key given to the creator', () => {
    const { ownerKey, ownerKeyHash } = createOwnerKey()
    expect(ownerKeyHash).not.toContain(ownerKey)
    expect(matchesOwnerKey(ownerKey, ownerKeyHash)).toBe(true)
    expect(matchesOwnerKey(createOwnerKey().ownerKey, ownerKeyHash)).toBe(false)
    expect(matchesOwnerKey(undefined, ownerKeyHash)).toBe(false)
    expect(matchesOwnerKey(ownerKey, null)).toBe(false)
  })
})
