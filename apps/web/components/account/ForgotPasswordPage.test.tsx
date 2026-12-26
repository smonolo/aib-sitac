import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { requestPassword } from '@/lib/account-api'
import { ApiError } from '@/lib/api'
import { ForgotPasswordPage } from './ForgotPasswordPage'

jest.mock('@/lib/account-api')

test('says the request was sent only when it was', async () => {
  window.matchMedia = jest.fn().mockReturnValue({ matches: false })
  jest
    .mocked(requestPassword)
    .mockRejectedValueOnce(new ApiError('Password requests are off', 503))
    .mockResolvedValueOnce()
  const user = userEvent.setup()
  render(<ForgotPasswordPage />)
  await user.type(screen.getByLabelText('Email'), 'sala@example.com')
  const submit = screen.getByRole('button', { name: 'Invia richiesta' })
  await user.click(submit)
  expect(await screen.findByRole('alert')).toHaveTextContent(
    'Il servizio non è disponibile al momento.'
  )
  await user.click(submit)
  expect(
    await screen.findByRole('heading', { name: 'Richiesta inviata' })
  ).toBeVisible()
  expect(requestPassword).toHaveBeenLastCalledWith('sala@example.com')
})
