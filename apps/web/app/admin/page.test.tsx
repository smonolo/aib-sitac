import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import {
  deleteAdminIncidents,
  getAdminOverview,
  listAdminIncidents,
  listAdminUsers,
  updateAdminIncident,
  updateAdminUser,
} from '@/lib/admin-api'
import { ApiError } from '@/lib/api'
import AdminPage from './page'

jest.mock('@/lib/admin-api')

const incident = {
  id: 'i1',
  title: 'Bosco',
  createdAt: '2026-10-01T10:00:00.000Z',
  createdBy: null,
  ownerEmail: 'sala@example.com',
  hasPassphrase: false,
  changes: 3,
  bytes: 900,
  lastActivityAt: '2026-10-02T10:00:00.000Z',
}

describe('AdminPage', () => {
  beforeEach(() => {
    window.matchMedia = jest.fn().mockReturnValue({
      matches: false,
      addEventListener: jest.fn(),
      removeEventListener: jest.fn(),
    })
  })

  test('looks like a missing page to everyone else', async () => {
    jest
      .mocked(getAdminOverview)
      .mockRejectedValue(new ApiError('Not found', 404))
    render(<AdminPage />)
    expect(
      await screen.findByRole('heading', { name: 'Pagina non trovata' })
    ).toBeVisible()
    expect(listAdminIncidents).not.toHaveBeenCalled()
  })

  test('deletes only the selected rooms, after confirmation', async () => {
    jest.mocked(getAdminOverview).mockResolvedValue({
      users: 1,
      incidents: 2,
      unownedIncidents: 0,
      storageBytes: 1,
      storageLimitBytes: 2,
    })
    jest.mocked(listAdminIncidents).mockResolvedValue({
      items: [incident, { ...incident, id: 'i2', title: 'Valle' }],
      page: 1,
      pageSize: 50,
      total: 2,
      totalPages: 1,
    })
    jest.mocked(deleteAdminIncidents).mockResolvedValue({ count: 1 })
    render(<AdminPage />)
    const user = userEvent.setup()
    await user.click(await screen.findByLabelText('Seleziona Valle'))
    await user.click(screen.getByRole('button', { name: 'Elimina' }))
    expect(deleteAdminIncidents).not.toHaveBeenCalled()
    await user.click(
      within(screen.getByRole('dialog')).getByRole('button', {
        name: 'Elimina',
      })
    )
    await waitFor(() =>
      expect(deleteAdminIncidents).toHaveBeenCalledWith(['i2'])
    )
  })

  test.each([
    [12_000, '12 kB di 500 MB'],
    [3 * 1024 * 1024, '3 MB di 500 MB'],
  ])('shows %i stored bytes as %s', async (storageBytes, expected) => {
    jest.mocked(getAdminOverview).mockResolvedValue({
      users: 1,
      incidents: 0,
      unownedIncidents: 0,
      storageBytes,
      storageLimitBytes: 500 * 1024 * 1024,
    })
    jest.mocked(listAdminIncidents).mockResolvedValue({
      items: [],
      page: 1,
      pageSize: 50,
      total: 0,
      totalPages: 1,
    })
    render(<AdminPage />)
    expect(await screen.findByText(expected)).toBeVisible()
    expect(await screen.findByText('Nessun risultato.')).toBeVisible()
  })

  test('filters from the menu, keeping the search', async () => {
    jest.mocked(getAdminOverview).mockResolvedValue({
      users: 1,
      incidents: 120,
      unownedIncidents: 0,
      storageBytes: 1,
      storageLimitBytes: 2,
    })
    jest.mocked(listAdminIncidents).mockImplementation(async query => ({
      items: [incident],
      page: query.page,
      pageSize: 50,
      total: 120,
      totalPages: 3,
    }))
    render(<AdminPage />)
    const user = userEvent.setup()
    const search = await screen.findByRole('searchbox')
    await user.type(search, 'bosco')
    await waitFor(() =>
      expect(listAdminIncidents).toHaveBeenLastCalledWith(
        expect.objectContaining({ q: 'bosco', filter: 'all' })
      )
    )
    await user.click(await screen.findByRole('button', { name: 'Successivi' }))
    await waitFor(() =>
      expect(listAdminIncidents).toHaveBeenLastCalledWith(
        expect.objectContaining({ q: 'bosco', page: 2 })
      )
    )
    await user.click(
      screen.getByRole('button', { name: 'Filtra gli interventi: Tutti' })
    )
    await user.click(
      await screen.findByRole('menuitemradio', { name: 'Senza segni' })
    )
    await waitFor(() =>
      expect(listAdminIncidents).toHaveBeenLastCalledWith(
        expect.objectContaining({ q: 'bosco', page: 1, filter: 'empty' })
      )
    )
    expect(search).toHaveValue('bosco')
    expect(
      await screen.findByRole('button', {
        name: 'Filtra gli interventi: Senza segni',
      })
    ).toBeVisible()
  })

  test('opens on the account linked from an alert', async () => {
    window.history.replaceState(null, '', '/admin?user=u1')
    jest.mocked(getAdminOverview).mockResolvedValue({
      users: 2,
      incidents: 0,
      unownedIncidents: 0,
      storageBytes: 1,
      storageLimitBytes: 2,
    })
    jest.mocked(listAdminUsers).mockResolvedValue({
      items: [],
      page: 1,
      pageSize: 50,
      total: 0,
      totalPages: 1,
    })
    render(<AdminPage />)
    expect(await screen.findByRole('searchbox')).toHaveValue('u1')
    expect(await screen.findByText('Nessun risultato.')).toBeVisible()
    expect(listAdminUsers).toHaveBeenCalledWith(
      expect.objectContaining({ q: 'u1' })
    )
    expect(listAdminIncidents).not.toHaveBeenCalled()
    window.history.replaceState(null, '', '/')
  })

  describe('editing a user', () => {
    const account = {
      id: 'u1',
      email: 'mara@example.com',
      fullName: 'Mara Rossi',
      createdAt: '2026-10-01T10:00:00.000Z',
      lastLoginAt: null,
      incidents: 0,
      isAdmin: false,
      isBanned: false,
    }

    async function openDialog(row: typeof account) {
      jest.mocked(getAdminOverview).mockResolvedValue({
        users: 1,
        incidents: 0,
        unownedIncidents: 0,
        storageBytes: 1,
        storageLimitBytes: 2,
      })
      jest.mocked(listAdminUsers).mockResolvedValue({
        items: [row],
        page: 1,
        pageSize: 50,
        total: 1,
        totalPages: 1,
      })
      window.history.replaceState(null, '', '/admin?user=u1')
      render(<AdminPage />)
      const user = userEvent.setup()
      await user.click(
        await screen.findByRole('button', { name: `Gestisci ${row.email}` })
      )
      return user
    }

    afterEach(() => window.history.replaceState(null, '', '/'))

    test('sends only what changed, and explains a taken email', async () => {
      jest
        .mocked(updateAdminUser)
        .mockRejectedValueOnce(new ApiError('Email not available', 409))
        .mockResolvedValueOnce()
      const user = await openDialog(account)
      const save = await screen.findByRole('button', { name: 'Salva' })
      expect(save).toBeDisabled()
      const email = screen.getByLabelText('Email')
      await user.clear(email)
      await user.type(email, 'nuova@example.com')
      await user.click(save)
      expect(await screen.findByRole('alert')).toHaveTextContent(
        'Questa email ha già un account o è riservata.'
      )
      expect(updateAdminUser).toHaveBeenLastCalledWith('u1', {
        email: 'nuova@example.com',
      })
      await user.click(save)
      await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    })

    test('an admin can be renamed but keeps the email', async () => {
      jest.mocked(updateAdminUser).mockResolvedValueOnce()
      const user = await openDialog({ ...account, isAdmin: true })
      expect(await screen.findByLabelText('Email')).toBeDisabled()
      const name = screen.getByLabelText('Nome completo')
      const save = screen.getByRole('button', { name: 'Salva' })
      await user.clear(name)
      expect(save).toBeDisabled()
      await user.type(name, 'Mara Bianchi')
      await user.click(save)
      await waitFor(() =>
        expect(updateAdminUser).toHaveBeenLastCalledWith('u1', {
          fullName: 'Mara Bianchi',
        })
      )
    })

    test.each([
      [false, true],
      [true, false],
    ])('banned %s becomes %s', async (isBanned, banned) => {
      jest.mocked(updateAdminUser).mockResolvedValueOnce()
      const user = await openDialog({ ...account, isBanned })
      expect(screen.queryAllByText('Bloccato')).toHaveLength(isBanned ? 1 : 0)
      await user.click(await screen.findByLabelText('Blocca l’account'))
      await user.click(screen.getByRole('button', { name: 'Salva' }))
      await waitFor(() =>
        expect(updateAdminUser).toHaveBeenLastCalledWith('u1', { banned })
      )
    })

    test('an admin cannot be banned', async () => {
      await openDialog({ ...account, isAdmin: true })
      expect(await screen.findByLabelText('Email')).toBeDisabled()
      expect(screen.queryByLabelText('Blocca l’account')).toBeNull()
    })
  })

  test('edits only what changed, and explains an unknown account', async () => {
    jest.mocked(getAdminOverview).mockResolvedValue({
      users: 1,
      incidents: 1,
      unownedIncidents: 0,
      storageBytes: 1,
      storageLimitBytes: 2,
    })
    jest.mocked(listAdminIncidents).mockResolvedValue({
      items: [incident],
      page: 1,
      pageSize: 50,
      total: 1,
      totalPages: 1,
    })
    jest
      .mocked(updateAdminIncident)
      .mockRejectedValueOnce(new ApiError('No such account', 422))
      .mockResolvedValueOnce()
    render(<AdminPage />)
    const user = userEvent.setup()
    await user.click(
      await screen.findByRole('button', { name: 'Gestisci Bosco' })
    )
    const save = await screen.findByRole('button', { name: 'Salva' })
    expect(save).toBeDisabled()
    const email = screen.getByLabelText('Email dell’account')
    expect(email).toHaveValue('sala@example.com')
    await user.clear(email)
    await user.type(email, 'nuovo@example.com')
    await user.type(screen.getByLabelText('Nuova password'), 'segreta')
    await user.click(save)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Nessun account con questa email.'
    )
    expect(updateAdminIncident).toHaveBeenLastCalledWith('i1', {
      ownerEmail: 'nuovo@example.com',
      passphrase: 'segreta',
    })
    await user.click(save)
    await waitFor(() => expect(screen.queryByRole('dialog')).toBeNull())
    expect(listAdminIncidents).toHaveBeenCalledTimes(2)
  })
})
