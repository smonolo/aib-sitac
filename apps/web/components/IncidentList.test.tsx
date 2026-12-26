import { act, render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useSyncExternalStore } from 'react'
import type { ListIncidentsQuery } from '@aib-sitac/core'
import { ApiError } from '@/lib/api'
import { IncidentList } from './IncidentList'

const listeners = new Set<() => void>()

jest.mock('next/navigation', () => ({
  useSearchParams: () =>
    new URLSearchParams(
      useSyncExternalStore(
        listener => {
          listeners.add(listener)
          return () => listeners.delete(listener)
        },
        () => window.location.search
      )
    ),
}))

const load = jest.fn((query: ListIncidentsQuery) => {
  const page = Math.min(query.page ?? 1, 3)
  return Promise.resolve({
    items: [
      {
        id: `i${page}`,
        title: `Intervento ${page}`,
        createdAt: '2026-10-01T10:00:00.000Z',
        createdBy: null,
        hasPassphrase: false,
        hasOwner: true,
        isOwner: false,
        schemaVersion: 1 as const,
        centerLng: 0,
        centerLat: 0,
        zoom: 9,
      },
    ],
    page,
    pageSize: 20,
    total: 41,
    totalPages: 3,
  })
})

describe('IncidentList', () => {
  beforeEach(() => {
    Element.prototype.scrollIntoView = jest.fn()
    for (const method of ['pushState', 'replaceState'] as const) {
      const original = History.prototype[method]
      jest.spyOn(window.history, method).mockImplementation((...args) => {
        original.apply(window.history, args)
        listeners.forEach(listener => listener())
      })
    }
  })

  afterEach(() => {
    jest.restoreAllMocks()
    window.history.replaceState(null, '', '/')
  })

  const show = () =>
    render(<IncidentList title="Interventi" empty="Vuoto" load={load} />)

  test('opens the page in the address and moves between pages', async () => {
    window.history.replaceState(null, '', '/?page=3')
    show()
    expect(await screen.findByText('41–41 di 41')).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: 'Precedenti' }))
    expect(window.location.search).toBe('?page=2')
    expect(await screen.findByText('Intervento 2')).toBeVisible()
    expect(screen.getByRole('button', { name: 'Pagina 2' })).toHaveAttribute(
      'aria-current',
      'page'
    )
  })

  test('a new search starts from the first page', async () => {
    window.history.replaceState(null, '', '/?page=2')
    show()
    await screen.findByText('Intervento 2')
    await userEvent.type(screen.getByRole('searchbox'), 'val di')
    await waitFor(() => expect(window.location.search).toBe('?q=val+di'))
    expect(load).toHaveBeenLastCalledWith({
      q: 'val di',
      page: 1,
      pageSize: 20,
    })
    act(() => window.history.pushState(null, '', '/'))
    await waitFor(() => expect(screen.getByRole('searchbox')).toHaveValue(''))
  })

  test('an expired session is not mistaken for a room password', async () => {
    load.mockRejectedValueOnce(new ApiError('Sign in required', 401))
    show()
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'La sessione è scaduta. Accedi di nuovo.'
    )
  })

  test('ignores a page that is not a number', async () => {
    window.history.replaceState(null, '', '/?page=-4x')
    show()
    await screen.findByText('Intervento 1')
    expect(load).toHaveBeenLastCalledWith({ q: '', page: 1, pageSize: 20 })
  })
})
