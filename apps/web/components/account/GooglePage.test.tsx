import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { SessionProvider } from '@/components/SessionProvider'
import { connectGoogle, finishGoogle, getAccount } from '@/lib/account-api'
import { ApiError } from '@/lib/api'
import { rememberNextPath } from '@/lib/next-path'
import { GooglePage } from './GooglePage'

const replace = jest.fn()
const router = { replace }

jest.mock('@/lib/account-api')
jest.mock('next/navigation', () => ({
  usePathname: () => '/login/google',
  useRouter: () => router,
}))

const account = {
  id: 'u1',
  email: 'sala@example.com',
  fullName: 'Anna Rossi',
  isAdmin: false,
  isBanned: false,
  hasPassword: false,
  hasGoogle: true,
  createdAt: '2026-10-01T10:00:00.000Z',
}

function open(search: string) {
  window.history.replaceState(null, '', `/login/google${search}`)
  render(
    <SessionProvider>
      <GooglePage />
    </SessionProvider>
  )
}

describe('GooglePage', () => {
  beforeEach(() => {
    jest.clearAllMocks()
    sessionStorage.clear()
    window.matchMedia = jest.fn().mockReturnValue({ matches: false })
    jest.mocked(getAccount).mockResolvedValue(null)
  })

  test('signs in, returns to the page and hides the code', async () => {
    rememberNextPath('/new')
    jest.mocked(finishGoogle).mockResolvedValue({ account })
    open('?code=c1&state=s1')
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/new'))
    expect(finishGoogle).toHaveBeenCalledWith('c1', 's1')
    expect(window.location.search).toBe('')
  })

  test('an existing account needs its password once', async () => {
    jest
      .mocked(finishGoogle)
      .mockResolvedValue({ account: null, email: account.email })
    jest
      .mocked(connectGoogle)
      .mockRejectedValueOnce(new ApiError('Wrong password', 400))
      .mockResolvedValueOnce(account)
    open('?code=c1&state=s1')
    const user = userEvent.setup()
    await user.type(await screen.findByLabelText('Password'), 'la-password')
    expect(replace).not.toHaveBeenCalled()
    const submit = screen.getByRole('button', { name: 'Collega e accedi' })
    await user.click(submit)
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Password non corretta.'
    )
    await user.click(submit)
    await waitFor(() => expect(replace).toHaveBeenCalledWith('/account'))
  })

  test('explains a cancelled sign-in', async () => {
    open('?error=access_denied&state=s1')
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'L’accesso con Google è scaduto o non è riuscito.'
    )
    expect(finishGoogle).not.toHaveBeenCalled()
    expect(
      screen.getByRole('link', { name: 'Torna alla pagina di accesso' })
    ).toHaveAttribute('href', '/login')
  })
})
