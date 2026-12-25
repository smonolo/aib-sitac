import { render, screen } from '@testing-library/react'
import HomePage from './page'

jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  listIncidents: jest.fn(() =>
    Promise.resolve({ items: [], page: 1, totalPages: 1, total: 0 })
  ),
}))

describe('HomePage', () => {
  beforeEach(() => {
    window.matchMedia = jest.fn().mockReturnValue({
      matches: false,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    })
  })

  test('warns that the app is not for real emergencies', async () => {
    render(<HomePage />)
    expect(
      screen.getAllByText(
        'Versione di prova: non usarla per gestire emergenze reali.'
      )[0]
    ).toBeVisible()
    expect(await screen.findByText('Nessun intervento trovato.')).toBeVisible()
  })

  test('creating starts on its own page', async () => {
    render(<HomePage />)
    expect(
      screen.getByRole('link', { name: 'Nuovo intervento' })
    ).toHaveAttribute('href', '/new')
    expect(await screen.findByText('Nessun intervento trovato.')).toBeVisible()
  })
})
