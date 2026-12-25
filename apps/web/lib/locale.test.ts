import { parseLocale, preferredLocale } from './locale'

describe('preferredLocale', () => {
  test.each([
    ['it-IT,it;q=0.9,en;q=0.8', 'it'],
    ['en-GB,en;q=0.9,it;q=0.8', 'en'],
    ['de-DE,de;q=0.9,en;q=0.8', 'en'],
    ['fr-FR', 'it'],
    [null, 'it'],
  ])('%s → %s', (header, expected) => {
    expect(preferredLocale(header)).toBe(expected)
  })
})

test('parseLocale ignores unknown values', () => {
  expect(parseLocale('en')).toBe('en')
  expect(parseLocale('de')).toBeNull()
  expect(parseLocale(undefined)).toBeNull()
})
