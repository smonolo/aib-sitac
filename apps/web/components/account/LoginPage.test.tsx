import { render, screen } from '@testing-library/react'
import { LocaleProvider } from '@/components/LocaleProvider'
import { SessionProvider } from '@/components/SessionProvider'
import { getAccount, isGoogleEnabled } from '@/lib/account-api'
import { LoginPage } from './LoginPage'

jest.mock('@/lib/account-api')
jest.mock('next/navigation', () => ({
  usePathname: () => '/login',
  useRouter: () => ({ replace: jest.fn() }),
}))

test('has no navbar, but keeps the way home and the test notice', async () => {
  window.matchMedia = jest.fn().mockReturnValue({ matches: false })
  jest.mocked(getAccount).mockResolvedValue(null)
  jest.mocked(isGoogleEnabled).mockResolvedValue(false)
  render(
    <LocaleProvider initialLocale="it">
      <SessionProvider>
        <LoginPage nextPath="/account" />
      </SessionProvider>
    </LocaleProvider>
  )
  expect(await screen.findByRole('button', { name: 'Accedi' })).toBeEnabled()
  expect(screen.queryByRole('navigation', { name: 'Principale' })).toBeNull()
  expect(screen.getByRole('link', { name: /home/ })).toHaveAttribute(
    'href',
    '/'
  )
  expect(screen.getByRole('link', { name: 'Crea account' })).toHaveAttribute(
    'href',
    '/register'
  )
  expect(
    screen.getByText(
      'Versione di prova: non usarla per gestire emergenze reali.'
    )
  ).toBeVisible()
})
