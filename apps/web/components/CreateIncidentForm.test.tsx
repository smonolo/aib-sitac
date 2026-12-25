import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { SitacIncident } from '@aib-sitac/core'
import { ApiError, createIncident } from '@/lib/api'
import { readPassphrase } from '@/lib/storage'
import { CreateIncidentForm } from './CreateIncidentForm'

const mockRouter = { push: jest.fn() }

jest.mock('next/navigation', () => ({ useRouter: () => mockRouter }))
jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  createIncident: jest.fn(),
}))

async function create() {
  render(<CreateIncidentForm />)
  const user = userEvent.setup()
  await user.type(screen.getByLabelText('Titolo'), 'Bosco')
  await user.type(screen.getByLabelText('Password (opzionale)'), 'segreta')
  await user.click(screen.getByRole('button', { name: 'Crea intervento' }))
}

describe('CreateIncidentForm', () => {
  test('opens the new room already unlocked', async () => {
    jest.mocked(createIncident).mockResolvedValue({ id: 'i9' } as SitacIncident)
    await create()
    await waitFor(() => expect(mockRouter.push).toHaveBeenCalledWith('/i/i9'))
    expect(readPassphrase('i9')).toBe('segreta')
  })

  test('explains when too many rooms were created', async () => {
    jest
      .mocked(createIncident)
      .mockRejectedValue(new ApiError('Too many requests', 429))
    await create()
    expect(
      await screen.findByText(
        'Hai creato troppi interventi. Riprova più tardi.'
      )
    ).toBeVisible()
  })
})
