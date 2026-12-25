import { SYMBOL_IDS } from '@aib-sitac/core'
import {
  copyFor,
  documentCopy,
  drawHintForGeometry,
  formatPageOf,
  formatTemplate,
  geometryKindLabel,
} from './i18n'
import { LOCALES } from './locale'

function placeholders(value: unknown): unknown {
  if (typeof value === 'string') return (value.match(/\{\w+\}/g) ?? []).sort()
  return Object.fromEntries(
    Object.entries(value as object).map(([key, entry]) => [
      key,
      placeholders(entry),
    ])
  )
}

describe.each(LOCALES)('%s copy', locale => {
  const c = copyFor(locale)

  test('has the same keys and placeholders as Italian', () => {
    expect(placeholders(c)).toEqual(placeholders(copyFor('it')))
  })

  test('names every symbol and geometry', () => {
    for (const id of SYMBOL_IDS) {
      expect(c.symbolPurpose[id].length).toBeGreaterThan(10)
      expect(c.symbolLabel[id]).toBeTruthy()
    }
    for (const kind of ['point', 'line', 'arrow', 'polygon', 'text'] as const) {
      expect(geometryKindLabel(c, kind)).toBeTruthy()
      expect(drawHintForGeometry(c, kind).length).toBeGreaterThan(5)
    }
  })

  test('keeps the notices about status and independence', () => {
    expect(c.testNotice).toMatch(/emergenze reali|real emergencies/)
    expect(c.unofficial).toMatch(/non ufficiale|unofficial/)
    expect(c.unofficial).toMatch(/Protezione Civile/)
  })
})

test('documentCopy follows the page language', () => {
  document.documentElement.lang = 'en'
  expect(documentCopy()).toBe(copyFor('en'))
  document.documentElement.lang = 'it'
  expect(documentCopy()).toBe(copyFor('it'))
})

test('format helpers', () => {
  expect(formatPageOf(copyFor('it'), 1, 3)).toBe('Pagina 1 / 3')
  expect(formatPageOf(copyFor('en'), 1, 3)).toBe('Page 1 / 3')
  expect(formatTemplate('“{name}”', { name: '$& $1' })).toBe('“$& $1”')
})
