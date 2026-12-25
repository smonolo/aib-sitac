import { safeNextPath, withNextPath } from './next-path'

describe('safeNextPath', () => {
  test('keeps paths inside the app', () => {
    expect(safeNextPath('/i/abc?step=2')).toBe('/i/abc?step=2')
    expect(safeNextPath('/')).toBe('/')
  })

  test('never leaves the app', () => {
    for (const next of [
      undefined,
      ['/i/abc'],
      '',
      'https://evil.example',
      '//evil.example',
      '/\\evil.example',
      '/\t/evil.example',
      'javascript:alert(1)',
    ]) {
      expect(safeNextPath(next)).toBe('/account')
    }
  })

  test('is carried between sign-in pages', () => {
    expect(withNextPath('/login', '/account')).toBe('/login')
    expect(withNextPath('/login', '/i/abc')).toBe('/login?next=%2Fi%2Fabc')
  })
})
