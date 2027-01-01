import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SessionProvider } from '@/components/SessionProvider'
import { changePassword, getAccount, renameAccount } from '@/lib/account-api'
import { ApiError } from '@/lib/api'
import SettingsPage from './page'

jest.mock('@/lib/account-api')
jest.mock('next/navigation', () => ({ usePathname: () => '/account/settings' }))

const account = {
  id: 'u1',
  email: 'sala@example.com',
  fullName: 'Anna Rossi',
  isAdmin: false,
  isBanned: false,
  createdAt: '2026-10-01T10:00:00.000Z',
}

describe('SettingsPage', () => {
  beforeEach(async () => {
    jest.mocked(getAccount).mockResolvedValue(account)
    render(
      <SessionProvider>
        <SettingsPage />
      </SessionProvider>
    )
    await screen.findByText('Anna Rossi')
  })

  test('is read-only until a dialog is opened', () => {
    expect(screen.getByText('sala@example.com')).toBeVisible()
    expect(screen.queryByRole('textbox')).toBeNull()
    expect(screen.queryByLabelText('Password attuale')).toBeNull()
  })

  test('changes the full name in a dialog', async () => {
    const user = userEvent.setup()
    jest
      .mocked(renameAccount)
      .mockResolvedValue({ ...account, fullName: 'Anna Bianchi' })
    await user.click(
      screen.getByRole('button', { name: 'Modifica: Nome completo' })
    )
    const input = await screen.findByLabelText('Nome completo')
    expect(input).toHaveValue('Anna Rossi')
    expect(screen.queryByRole('button', { name: 'Rimuovi nome' })).toBeNull()
    await user.clear(input)
    await user.type(input, 'Anna Bianchi')
    await user.click(screen.getByRole('button', { name: 'Salva' }))
    expect(renameAccount).toHaveBeenCalledWith('Anna Bianchi')
    expect(await screen.findByText('Anna Bianchi')).toBeInTheDocument()
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
  })

  test('keeps the password dialog open until the change works', async () => {
    const user = userEvent.setup()
    jest
      .mocked(changePassword)
      .mockRejectedValueOnce(new ApiError('Wrong password', 400))
      .mockResolvedValueOnce()
    await user.click(screen.getByRole('button', { name: 'Cambia password' }))
    const dialog = await screen.findByRole('dialog')
    await user.type(screen.getByLabelText('Password attuale'), 'vecchia-pass')
    await user.type(screen.getByLabelText('Nuova password'), 'nuova-password')
    const submit = dialog.querySelector('button[type="submit"]')!
    await user.click(submit)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'La password attuale non è corretta.'
    )
    await user.click(submit)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(changePassword).toHaveBeenLastCalledWith(
      'vecchia-pass',
      'nuova-password'
    )
    expect(screen.getByText(/^Password cambiata\./)).toBeVisible()
  })
})
