import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { SitacIncident } from '@aib-sitac/core'
import { claimIncident, deleteIncident, updateIncident } from '@/lib/api'
import { useSession } from './SessionProvider'
import { readOwnerKey } from '@/lib/storage'
import { RoomSettingsDialog } from './RoomSettingsDialog'

jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  updateIncident: jest.fn(),
  claimIncident: jest.fn(),
  deleteIncident: jest.fn(),
}))

jest.mock('./SessionProvider', () => ({ useSession: jest.fn() }))

const account = {
  id: 'u1',
  email: 'sala@example.com',
  fullName: null,
  isAdmin: false,
  isBanned: false,
  hasPassword: true,
  hasGoogle: false,
  createdAt: '2026-10-01T10:00:00.000Z',
}

function signInAs(current: typeof account | null) {
  jest.mocked(useSession).mockReturnValue({
    loading: false,
    account: current,
    setAccount: () => {},
  })
}

const incident: SitacIncident = {
  id: 'i1',
  title: 'Bosco',
  createdAt: '2026-10-01T10:00:00.000Z',
  createdBy: null,
  centerLng: 9,
  centerLat: 45,
  zoom: 12,
  hasPassphrase: false,
  hasOwner: true,
  isOwner: true,
  schemaVersion: 1,
}

const unowned = { ...incident, hasOwner: false, isOwner: false }

describe('RoomSettingsDialog', () => {
  beforeEach(() => {
    window.localStorage.clear()
    window.localStorage.setItem('aib-sitac-owner:i1', 'chiave')
    signInAs(null)
  })

  test('a room from before accounts cannot be changed by others', () => {
    window.localStorage.clear()
    render(<RoomSettingsDialog open incident={unowned} onClose={() => {}} />)
    expect(screen.getByText(/non appartiene a nessun account/)).toBeVisible()
    expect(screen.queryByLabelText('Titolo')).toBeNull()
  })

  test('offers to remove the password only when there is one', () => {
    const { rerender } = render(
      <RoomSettingsDialog open incident={incident} onClose={() => {}} />
    )
    expect(screen.queryByRole('button', { name: 'Rimuovi' })).toBeNull()
    rerender(
      <RoomSettingsDialog
        open
        incident={{ ...incident, hasPassphrase: true }}
        onClose={() => {}}
      />
    )
    expect(screen.getByRole('button', { name: 'Rimuovi' })).toBeEnabled()
  })

  test('hands over the new password before the change ends', async () => {
    const user = userEvent.setup()
    const steps: string[] = []
    jest.mocked(updateIncident).mockImplementation(async () => {
      steps.push('request')
      return { ...incident, hasPassphrase: true }
    })
    render(
      <RoomSettingsDialog
        open
        incident={incident}
        onClose={() => {}}
        onPassphraseChanging={changing => steps.push(`changing ${changing}`)}
        onPassphraseChange={next => steps.push(`password ${next}`)}
      />
    )
    await user.type(screen.getByLabelText('Password'), 'bosco')
    await user.click(screen.getByRole('button', { name: 'Imposta' }))
    await waitFor(() =>
      expect(steps).toEqual([
        'changing true',
        'request',
        'password bosco',
        'changing false',
      ])
    )
    expect(updateIncident).toHaveBeenCalledWith('i1', { passphrase: 'bosco' })
  })

  test('the password of an account room does not let others manage it', () => {
    render(
      <RoomSettingsDialog
        open
        incident={{ ...incident, hasPassphrase: true, isOwner: false }}
        onClose={() => {}}
      />
    )
    expect(screen.getByText(/solo dall’account che lo ha creato/)).toBeVisible()
    expect(screen.queryByLabelText('Titolo')).toBeNull()
    expect(
      screen.queryByRole('button', { name: 'Elimina intervento' })
    ).toBeNull()
  })

  test('its creator can save it after signing in', async () => {
    jest.mocked(claimIncident).mockResolvedValue(incident)
    const onIncidentChange = jest.fn()
    const { rerender } = render(
      <RoomSettingsDialog
        open
        incident={unowned}
        onClose={() => {}}
        onIncidentChange={onIncidentChange}
      />
    )
    expect(screen.getByRole('link', { name: 'Accedi' })).toHaveAttribute(
      'href',
      '/login?next=%2Fi%2Fi1'
    )
    signInAs(account)
    rerender(
      <RoomSettingsDialog
        open
        incident={{ ...unowned }}
        onClose={() => {}}
        onIncidentChange={onIncidentChange}
      />
    )
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Salva nel mio account' }))
    await waitFor(() => expect(onIncidentChange).toHaveBeenCalledWith(incident))
    expect(claimIncident).toHaveBeenCalledWith('i1', 'chiave')
    expect(readOwnerKey('i1')).toBeNull()
  })

  test('deleting asks for confirmation', async () => {
    signInAs(account)
    const user = userEvent.setup()
    const onDeleted = jest.fn()
    render(
      <RoomSettingsDialog
        open
        incident={incident}
        onClose={() => {}}
        onDeleted={onDeleted}
      />
    )
    await user.click(screen.getByRole('button', { name: 'Elimina intervento' }))
    expect(deleteIncident).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Elimina' }))
    await waitFor(() => expect(onDeleted).toHaveBeenCalled())
    expect(deleteIncident).toHaveBeenCalledWith('i1')
  })
})
