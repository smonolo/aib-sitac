import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { SitacIncident } from '@aib-sitac/core'
import { updateIncident } from '@/lib/api'
import { writeOwnerKey } from '@/lib/storage'
import { RoomSettingsDialog } from './RoomSettingsDialog'

jest.mock('@/lib/api', () => ({
  ...jest.requireActual('@/lib/api'),
  updateIncident: jest.fn(),
}))

const incident: SitacIncident = {
  id: 'i1',
  title: 'Bosco',
  createdAt: '2026-10-01T10:00:00.000Z',
  createdBy: null,
  centerLng: 9,
  centerLat: 45,
  zoom: 12,
  hasPassphrase: false,
  schemaVersion: 1,
}

describe('RoomSettingsDialog', () => {
  beforeEach(() => {
    window.localStorage.clear()
    writeOwnerKey(incident.id, 'chiave')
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
})
