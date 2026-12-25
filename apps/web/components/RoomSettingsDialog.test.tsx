import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { SitacIncident } from '@aib-sitac/core'
import { claimIncident, deleteIncident, updateIncident } from '@/lib/api'
import { useSession } from './SessionProvider'
import { readOwnerKey, writeOwnerKey } from '@/lib/storage'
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
  expiresAt: null,
  hasOwner: false,
  isOwner: false,
  schemaVersion: 1,
}

describe('RoomSettingsDialog', () => {
  beforeEach(() => {
    window.localStorage.clear()
    writeOwnerKey(incident.id, 'chiave')
    signInAs(null)
  })

  test('an open room can be changed only where it was created', () => {
    window.localStorage.clear()
    render(
      <RoomSettingsDialog
        open
        incident={incident}
        passphrase={null}
        onClose={() => {}}
      />
    )
    expect(screen.getByText(/solo dal browser che lo ha creato/)).toBeVisible()
    expect(screen.queryByLabelText('Titolo')).toBeNull()
    expect(screen.queryByLabelText('Password')).toBeNull()
  })

  test('offers to remove the password only when there is one', () => {
    const { rerender } = render(
      <RoomSettingsDialog
        open
        incident={incident}
        passphrase={null}
        onClose={() => {}}
      />
    )
    expect(screen.queryByRole('button', { name: 'Rimuovi' })).toBeNull()
    rerender(
      <RoomSettingsDialog
        open
        incident={{ ...incident, hasPassphrase: true }}
        passphrase="bosco"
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
        passphrase={null}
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
    expect(updateIncident).toHaveBeenCalledWith(
      'i1',
      { passphrase: 'bosco' },
      { passphrase: null, ownerKey: 'chiave' }
    )
  })

  test('the password of an account room does not let others manage it', () => {
    render(
      <RoomSettingsDialog
        open
        incident={{ ...incident, hasPassphrase: true, hasOwner: true }}
        passphrase="bosco"
        onClose={() => {}}
      />
    )
    expect(screen.getByText(/solo dall’account che lo ha creato/)).toBeVisible()
    expect(screen.queryByLabelText('Titolo')).toBeNull()
    expect(
      screen.queryByRole('button', { name: 'Elimina intervento' })
    ).toBeNull()
  })

  test('a temporary room can be kept only after signing in', async () => {
    const temporary = { ...incident, expiresAt: '2026-10-08T10:00:00.000Z' }
    const kept = { ...incident, hasOwner: true, isOwner: true }
    jest.mocked(claimIncident).mockResolvedValue(kept)
    const onIncidentChange = jest.fn()
    const { rerender } = render(
      <RoomSettingsDialog
        open
        incident={temporary}
        passphrase={null}
        onClose={() => {}}
        onIncidentChange={onIncidentChange}
      />
    )
    expect(
      screen.getByRole('link', { name: 'Accedi per conservarlo' })
    ).toHaveAttribute('href', '/login?next=%2Fi%2Fi1')
    signInAs(account)
    rerender(
      <RoomSettingsDialog
        open
        incident={{ ...temporary }}
        passphrase={null}
        onClose={() => {}}
        onIncidentChange={onIncidentChange}
      />
    )
    await userEvent
      .setup()
      .click(screen.getByRole('button', { name: 'Salva nel mio account' }))
    await waitFor(() => expect(onIncidentChange).toHaveBeenCalledWith(kept))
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
        incident={{ ...incident, hasOwner: true, isOwner: true }}
        passphrase={null}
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
