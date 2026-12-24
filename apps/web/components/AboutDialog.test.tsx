import { render, screen } from '@testing-library/react'
import { AboutDialog } from './AboutDialog'

describe('AboutDialog', () => {
  test('warns that the app is not for real emergencies', () => {
    render(<AboutDialog open onClose={() => {}} />)
    expect(
      screen.getByText(
        'Versione di prova: non usarla per gestire emergenze reali.'
      )
    ).toBeInTheDocument()
  })
})
