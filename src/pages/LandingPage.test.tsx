import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router'
import LandingPage from './LandingPage'

describe('LandingPage', () => {
  it('links to the dashboard', () => {
    render(
      <MemoryRouter>
        <LandingPage />
      </MemoryRouter>,
    )
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent(/3D visualization/)
    expect(screen.getByRole('link', { name: /open dashboard/i })).toHaveAttribute(
      'href',
      '/dashboard',
    )
  })
})
