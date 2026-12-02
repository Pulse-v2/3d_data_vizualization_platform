import { render, screen, within } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import { FIXES, PIPELINE } from '@/features/landing/measurements'
import LandingPage from './LandingPage'

function renderPage() {
  render(
    <MemoryRouter>
      <LandingPage />
    </MemoryRouter>,
  )
}

describe('LandingPage', () => {
  it('links to the dashboard and the benchmark', () => {
    renderPage()
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/3D visualization/)
    expect(screen.getByRole('link', { name: /open dashboard/i })).toHaveAttribute(
      'href',
      '/dashboard',
    )
    expect(screen.getByRole('link', { name: /performance benchmark/i })).toHaveAttribute(
      'href',
      '/benchmark',
    )
    expect(screen.getByRole('img', { name: /the dashboard/i })).toBeInTheDocument()
  })

  it('has the portfolio sections the spec asks for', () => {
    renderPage()
    for (const name of ['What you can do', 'Technical highlights', 'Architecture', 'Performance']) {
      expect(screen.getByRole('heading', { level: 2, name })).toBeInTheDocument()
    }
    const highlights = screen.getByRole('region', { name: 'Technical highlights' })
    for (const tech of ['WebGL', 'Three.js', 'Web Workers', 'GPU rendering']) {
      expect(within(highlights).getByRole('heading', { name: tech })).toBeInTheDocument()
    }
    expect(screen.getByRole('list', { name: 'Data pipeline' })).toHaveTextContent(
      /Generate.*State.*Prepare.*Render/,
    )
  })

  it('shows the measured benchmark results', () => {
    renderPage()
    const table = screen.getByRole('table')
    const [head] = within(table).getAllByRole('rowgroup')
    expect(
      within(head!)
        .getAllByRole('columnheader')
        .map((h) => h.textContent),
    ).toEqual(['Step', '10,000', '50,000', '100,000'])
    const generate = within(table).getByRole('row', { name: new RegExp(PIPELINE[0]!.label) })
    expect(generate).toHaveTextContent(PIPELINE[0]!.values[2])
    expect(screen.getByRole('list', { name: 'Fixes found by profiling' })).toHaveTextContent(
      FIXES[0].value,
    )
  })
})
