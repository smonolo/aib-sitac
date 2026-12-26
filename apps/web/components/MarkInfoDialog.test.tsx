import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MarkInfoDialog } from './MarkInfoDialog'

describe('MarkInfoDialog', () => {
  test('does not render when closed', () => {
    const { container } = render(
      <MarkInfoDialog
        open={false}
        title="Testo"
        purpose="p"
        howTo="h"
        onClose={() => {}}
      />
    )
    expect(container).toBeEmptyDOMElement()
  })

  test('shows title purpose and how-to', () => {
    render(
      <MarkInfoDialog
        open
        title="Punto raccolta"
        kindLabel="testo"
        symbolId="note"
        purpose="Serve a etichettare."
        howTo="Tocca Modifica."
        onClose={() => {}}
      />
    )
    expect(screen.getByRole('dialog')).toHaveTextContent('Punto raccolta')
    expect(screen.getByRole('dialog')).toHaveTextContent('testo')
    expect(screen.getByRole('dialog')).toHaveTextContent('Serve a etichettare.')
    expect(screen.getByRole('dialog')).toHaveTextContent('Tocca Modifica.')
  })

  test('close button calls onClose', async () => {
    const user = userEvent.setup()
    const onClose = jest.fn()
    render(
      <MarkInfoDialog open title="X" purpose="p" howTo="h" onClose={onClose} />
    )
    await user.click(screen.getByRole('button', { name: 'Chiudi' }))
    expect(onClose).toHaveBeenCalledTimes(1)
  })

  test('backdrop calls onClose', async () => {
    const user = userEvent.setup()
    const onClose = jest.fn()
    render(
      <MarkInfoDialog open title="X" purpose="p" howTo="h" onClose={onClose} />
    )
    await waitFor(() =>
      expect(screen.getByRole('button', { name: 'Chiudi' })).toHaveFocus()
    )
    await user.click(
      document.querySelector('[data-slot=dialog-viewport]') as Element
    )
    expect(onClose).toHaveBeenCalledTimes(1)
  })
})
