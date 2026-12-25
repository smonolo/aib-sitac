import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import ErrorPage from '@/app/error'
import NotFoundPage from '@/app/not-found'

describe('message pages', () => {
  beforeEach(() => {
    window.matchMedia = jest.fn().mockReturnValue({
      matches: false,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    })
  })

  test('404 explains and links home without a retry', () => {
    render(<NotFoundPage />)
    expect(
      screen.getByRole('heading', { name: 'Pagina non trovata' })
    ).toBeVisible()
    expect(
      screen.getByRole('link', { name: 'Torna alla home' })
    ).toHaveAttribute('href', '/')
    expect(screen.queryByRole('button', { name: 'Riprova' })).toBeNull()
  })

  test('unexpected error can be retried', async () => {
    const retry = jest.fn()
    render(<ErrorPage retry={retry} />)
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Riprova' }))
    expect(retry).toHaveBeenCalledTimes(1)
  })
})
