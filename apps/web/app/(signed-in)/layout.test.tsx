import { render, screen } from '@testing-library/react'
import { SessionProvider } from '@/components/SessionProvider'
import { getAccount } from '@/lib/account-api'
import SignedInLayout from './layout'

jest.mock('@/lib/account-api')
jest.mock('next/navigation', () => ({
  usePathname: () => '/new',
  useRouter: () => ({ replace: jest.fn() }),
}))

const account = {
  id: 'u1',
  email: 'sala@example.com',
  fullName: 'Anna Rossi',
  isAdmin: false,
  isBanned: false,
  hasPassword: true,
  hasGoogle: false,
  createdAt: '2026-10-01T10:00:00.000Z',
}

function renderLayout(isBanned: boolean) {
  window.matchMedia = jest.fn().mockReturnValue({
    matches: false,
    addEventListener: jest.fn(),
    removeEventListener: jest.fn(),
  })
  jest.mocked(getAccount).mockResolvedValue({ ...account, isBanned })
  render(
    <SessionProvider>
      <SignedInLayout>
        <p>Contenuto</p>
      </SignedInLayout>
    </SessionProvider>
  )
}

describe('SignedInLayout', () => {
  test('shows the page to an account', async () => {
    renderLayout(false)
    expect(await screen.findByText('Contenuto')).toBeVisible()
  })

  test('a banned account only learns that it is blocked', async () => {
    renderLayout(true)
    expect(
      await screen.findByRole('heading', { name: 'Account bloccato' })
    ).toBeVisible()
    expect(screen.queryByText('Contenuto')).toBeNull()
  })
})
