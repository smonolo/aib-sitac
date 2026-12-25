import { StorageGuard } from '../src/common/capacity'
import { createSecret, matchesSecret } from '../src/common/secrets'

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
    const { secret, hash } = createSecret()
    expect(hash).not.toContain(secret)
    expect(matchesSecret(secret, hash)).toBe(true)
    expect(matchesSecret(createSecret().secret, hash)).toBe(false)
    expect(matchesSecret(undefined, hash)).toBe(false)
    expect(matchesSecret(secret, null)).toBe(false)
  })
})
