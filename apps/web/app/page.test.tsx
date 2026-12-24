import { render, screen } from '@testing-library/react'
import HomePage from './page'

jest.mock('next/navigation', () => ({
  useRouter: () => ({ push: jest.fn() }),
}))

jest.mock('@/lib/api', () => ({
  createIncident: jest.fn(),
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
      screen.getByText(
        'Versione di prova: non usarla per gestire emergenze reali.'
      )
    ).toBeInTheDocument()
    expect(await screen.findByText('Nessun intervento trovato.')).toBeVisible()
  })
})
