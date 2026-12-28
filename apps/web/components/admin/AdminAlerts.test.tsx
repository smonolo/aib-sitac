import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { ALERT_KINDS } from '@aib-sitac/core'
import { sendTestAlert } from '@/lib/admin-api'
import { ApiError } from '@/lib/api'
import { AdminAlerts } from './AdminAlerts'

jest.mock('@/lib/admin-api')

describe('AdminAlerts', () => {
  test('sends only the chosen alert and says it arrived', async () => {
    jest.mocked(sendTestAlert).mockResolvedValue({ result: 'sent' })
    render(<AdminAlerts />)
    expect(screen.getAllByRole('button')).toHaveLength(ALERT_KINDS.length)
    await userEvent.click(
      screen.getByRole('button', { name: 'Invia prova: Moltissimi segni' })
    )
    expect(await screen.findByText('Inviato a Discord.')).toBeVisible()
    expect(sendTestAlert).toHaveBeenCalledTimes(1)
    expect(sendTestAlert).toHaveBeenCalledWith('markBurst')
  })

  test('explains why nothing arrived', async () => {
    jest
      .mocked(sendTestAlert)
      .mockResolvedValueOnce({ result: 'off' })
      .mockResolvedValueOnce({ result: 'refused' })
      .mockRejectedValueOnce(new ApiError('Not signed in', 401))
    render(<AdminAlerts />)
    const button = screen.getByRole('button', {
      name: 'Invia prova: Email sospetta',
    })
    await userEvent.click(button)
    expect(await screen.findByText(/^Avvisi spenti/)).toBeVisible()
    await userEvent.click(button)
    expect(await screen.findByText(/^Discord non ha accettato/)).toBeVisible()
    await userEvent.click(button)
    expect(
      await screen.findByText(/^(?!Discord|Avvisi).*(sessione|accedi)/i)
    ).toBeVisible()
  })
})
