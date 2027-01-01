import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { Account } from '@aib-sitac/core'
import { LocaleProvider } from '@/components/LocaleProvider'
import { SessionProvider } from '@/components/SessionProvider'
import { getAccount, leaveAccount, signOut } from '@/lib/account-api'
import { PageShell } from './PageShell'

jest.mock('@/lib/account-api')
jest.mock('next/navigation', () => ({ usePathname: () => '/' }))

const account: Account = {
  id: 'u1',
  email: 'sala@example.com',
  fullName: 'Anna Rossi',
  isAdmin: false,
  isBanned: false,
  hasPassword: true,
  hasGoogle: false,
  createdAt: '2026-10-01T10:00:00.000Z',
}

function renderShell(current: Account | null) {
  jest.mocked(getAccount).mockResolvedValue(current)
  render(
    <LocaleProvider initialLocale="it">
      <SessionProvider>
        <PageShell>contenuto</PageShell>
      </SessionProvider>
    </LocaleProvider>
  )
}

describe('PageShell', () => {
  beforeEach(() => {
    window.matchMedia = jest.fn().mockReturnValue({ matches: false })
  })

  test('the account menu has settings and sign out', async () => {
    const user = userEvent.setup()
    renderShell(account)
    await user.click(await screen.findByRole('button', { name: /^Anna Rossi/ }))
    expect(
      await screen.findByRole('menuitem', { name: 'Impostazioni' })
    ).toHaveAttribute('href', '/account/settings')
    await user.click(screen.getByRole('menuitem', { name: 'Esci' }))
    expect(signOut).toHaveBeenCalled()
    expect(leaveAccount).toHaveBeenCalled()
  })

  test('a failed sign out is reported in the menu', async () => {
    const user = userEvent.setup()
    jest.mocked(signOut).mockRejectedValueOnce(new Error('offline'))
    renderShell(account)
    await user.click(await screen.findByRole('button', { name: /^Anna Rossi/ }))
    await user.click(await screen.findByRole('menuitem', { name: 'Esci' }))
    expect(await screen.findByRole('alert')).toBeVisible()
    expect(leaveAccount).not.toHaveBeenCalled()
  })

  test('accounts without a name show their email', async () => {
    renderShell({ ...account, fullName: null })
    expect(
      await screen.findByRole('button', { name: /^sala@example.com/ })
    ).toBeVisible()
  })

  test('only admins see the admin link', async () => {
    renderShell(account)
    await screen.findByRole('button', { name: /^Anna Rossi/ })
    expect(screen.queryByRole('link', { name: 'Admin' })).toBeNull()
  })

  test('admins get the admin link', async () => {
    renderShell({ ...account, isAdmin: true })
    const [link] = await screen.findAllByRole('link', { name: 'Admin' })
    expect(link).toHaveAttribute('href', '/admin')
  })

  test('the footer logo links to the OpenAIB site', async () => {
    renderShell(null)
    await screen.findByRole('link', { name: 'Accedi' })
    expect(screen.getByRole('link', { name: /^OpenAIB/ })).toHaveAttribute(
      'href',
      'https://openaib.io'
    )
  })

  test('switches language at once and remembers it', async () => {
    const user = userEvent.setup()
    renderShell(null)
    await user.click(screen.getByRole('button', { name: 'Lingua: Italiano' }))
    await user.click(
      await screen.findByRole('menuitemradio', { name: 'English' })
    )
    expect(
      await screen.findByRole('button', { name: 'Language: English' })
    ).toBeVisible()
    expect(document.documentElement.lang).toBe('en')
    expect(document.cookie).toContain('aib-sitac-lang=en')
    document.documentElement.lang = 'it'
  })

  test('applies the chosen theme', async () => {
    const user = userEvent.setup()
    renderShell(null)
    await user.click(screen.getByRole('button', { name: 'Tema: Sistema' }))
    await user.click(
      await screen.findByRole('menuitemradio', { name: 'Scuro' })
    )
    expect(
      await screen.findByRole('button', { name: 'Tema: Scuro' })
    ).toBeVisible()
    expect(document.documentElement).toHaveClass('dark')
  })
})
