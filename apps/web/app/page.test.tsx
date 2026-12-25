import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ApiError, createIncident } from '@/lib/api'
import { readOwnerKey } from '@/lib/storage'
import HomePage from './page'

const mockRouter = { push: jest.fn() }

jest.mock('next/navigation', () => ({
  useRouter: () => mockRouter,
  usePathname: () => '/',
}))

jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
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
  test('keeps the owner key and opens the new room', async () => {
    jest.mocked(createIncident).mockResolvedValue({
      id: 'i9',
      title: 'Bosco',
      createdAt: '2026-10-01T10:00:00.000Z',
      createdBy: null,
      centerLng: 9,
      centerLat: 45,
      zoom: 12,
      hasPassphrase: false,
      expiresAt: null,
      hasOwner: false,
      isOwner: false,
      schemaVersion: 1,
      ownerKey: 'chiave',
    })
    render(<HomePage />)
    const user = userEvent.setup()
    await user.type(screen.getByLabelText('Titolo'), 'Bosco')
    await user.click(screen.getByRole('button', { name: 'Crea intervento' }))
    await waitFor(() => expect(mockRouter.push).toHaveBeenCalledWith('/i/i9'))
    expect(readOwnerKey('i9')).toBe('chiave')
  })

  test('explains when too many rooms were created', async () => {
    jest
      .mocked(createIncident)
      .mockRejectedValue(new ApiError('Too many requests', 429))
    render(<HomePage />)
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Crea intervento' }))
    expect(
      await screen.findByText(
        'Hai creato troppi interventi. Riprova più tardi.'
      )
    ).toBeVisible()
  })
})
