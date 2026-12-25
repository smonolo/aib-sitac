import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { LocaleProvider } from './LocaleProvider'
import { Preferences } from './Preferences'

describe('Preferences', () => {
  beforeEach(() => {
    window.matchMedia = jest.fn().mockReturnValue({ matches: false })
  })

  test('switches language at once and remembers it', async () => {
    render(
      <LocaleProvider initialLocale="it">
        <Preferences />
      </LocaleProvider>
    )
    expect(screen.getByRole('group', { name: 'Lingua' })).toBeVisible()
    await userEvent.click(screen.getByRole('radio', { name: 'English' }))
    expect(screen.getByRole('group', { name: 'Language' })).toBeVisible()
    expect(document.documentElement.lang).toBe('en')
    expect(document.cookie).toContain('aib-sitac-lang=en')
  })

  test('applies the chosen theme', async () => {
    render(<Preferences />)
    await userEvent.click(screen.getByRole('radio', { name: 'Scuro' }))
    expect(screen.getByRole('radio', { name: 'Scuro' })).toBeChecked()
    expect(document.documentElement).toHaveClass('dark')
  })
})
