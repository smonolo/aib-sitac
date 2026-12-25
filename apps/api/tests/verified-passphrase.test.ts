import {
  RateLimiter,
  isVerifiedPassphrase,
  rememberVerifiedPassphrase,
} from '../src/common/security'
import { eventsQuerySchema } from '../src/common/validation'

test('a verified password only counts for the hash it was checked against', () => {
  rememberVerifiedPassphrase('segreto', 'hash-one')
  expect(isVerifiedPassphrase('segreto', 'hash-one')).toBe(true)
  expect(isVerifiedPassphrase('segreto', 'hash-two')).toBe(false)
  expect(isVerifiedPassphrase('sbagliata', 'hash-one')).toBe(false)
})

test('isExhausted reports the limit without using an attempt', () => {
  const limiter = new RateLimiter(2, 60_000)
  expect(limiter.isExhausted('a')).toBe(false)
  limiter.check('a')
  expect(limiter.isExhausted('a')).toBe(false)
  limiter.check('a')
  expect(limiter.isExhausted('a')).toBe(true)
  expect(limiter.isExhausted('b')).toBe(false)
})

test('the events query accepts only a sensible known count', () => {
  expect(eventsQuerySchema.parse({})).toEqual({ known: 0 })
  expect(eventsQuerySchema.parse({ known: '12' })).toEqual({ known: 12 })
  expect(eventsQuerySchema.safeParse({ known: '-1' }).success).toBe(false)
  expect(eventsQuerySchema.safeParse({ known: 'x' }).success).toBe(false)
})
