import { render, screen, waitFor, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { createMemoryRouter, RouterProvider } from 'react-router'
import { TooltipProvider } from '@/components/ui/tooltip'
import RouteErrorPage from '@/pages/RouteErrorPage'
import { routes } from './router'

// jsdom has no WebGL: the dashboard shows its text fallback instead of the canvas, which
// is enough to test routing and the page shell. The 3D view is covered by Playwright.
/** Lazy routes load their chunk first; coverage instrumentation makes that slower. */
const LAZY = { timeout: 5_000 }

function renderAt(path: string) {
  const router = createMemoryRouter(routes, { initialEntries: [path] })
  render(
    <TooltipProvider>
      <RouterProvider router={router} />
    </TooltipProvider>,
  )
  return router
}

describe('routes', () => {
  it('leads from the landing page to the dashboard', async () => {
    const user = userEvent.setup()
    const router = renderAt('/')
    expect(screen.getByRole('heading', { level: 1 })).toHaveTextContent('3D visualization')
    await user.click(screen.getByRole('link', { name: /open dashboard/i }))
    // The dashboard route is lazy: navigation completes once its chunk has loaded.
    await waitFor(() => expect(router.state.location.pathname).toBe('/dashboard'), LAZY)
  })

  it('renders the dashboard shell and loads the default dataset', async () => {
    renderAt('/dashboard')
    expect(
      await screen.findByRole('heading', { name: 'Logistics dashboard' }, LAZY),
    ).toBeInTheDocument()
    expect(screen.getByRole('combobox', { name: 'Search deliveries' })).toBeInTheDocument()
    // Without Worker support in jsdom, the dataset is generated on the main thread.
    await waitFor(() => expect(screen.getByTestId('record-count')).toHaveTextContent('10,000'), {
      timeout: 5_000,
    })
    const filters = screen.getByRole('region', { name: 'Filters' })
    expect(within(filters).getByRole('radiogroup', { name: 'Status' })).toBeInTheDocument()
    expect(screen.getByText('WebGL is not available in this browser.')).toBeInTheDocument()
  })

  it('shows the benchmark page', async () => {
    renderAt('/benchmark')
    expect(
      await screen.findByRole('heading', { name: 'Performance benchmark' }, LAZY),
    ).toBeVisible()
    expect(screen.getByRole('button', { name: 'Run benchmark' })).toBeEnabled()
  })

  it('shows a not-found page with a way back for unknown paths', async () => {
    const user = userEvent.setup()
    const router = renderAt('/no/such/page')
    expect(screen.getByRole('heading', { name: 'Page not found' })).toBeInTheDocument()
    await user.click(screen.getByRole('link', { name: 'Back to home' }))
    expect(router.state.location.pathname).toBe('/')
  })

  it('shows an error page when a page fails to load or render', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => {})
    vi.spyOn(console, 'warn').mockImplementation(() => {})
    const Crash = () => {
      throw new Error('Kaboom')
    }
    const router = createMemoryRouter(
      [
        {
          errorElement: <RouteErrorPage />,
          children: [
            {
              path: '/offline',
              lazy: async () => {
                throw new TypeError('Failed to fetch dynamically imported module: /page.js')
              },
            },
            { path: '/crash', Component: Crash },
          ],
        },
      ],
      { initialEntries: ['/crash'] },
    )
    render(<RouterProvider router={router} />)
    expect(await screen.findByRole('heading', { name: 'Something went wrong.' })).toBeVisible()
    expect(screen.getByText('Kaboom')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: 'Reload' })).toBeEnabled()

    await router.navigate('/offline')
    expect(
      await screen.findByRole('heading', { name: 'This page could not be loaded.' }),
    ).toBeVisible()
    expect(screen.getByRole('link', { name: 'Back to home' })).toHaveAttribute('href', '/')
  })

  it('applies a shared link to the dashboard and titles the page', async () => {
    renderAt('/dashboard?mode=geographic&vehicle=truck')
    expect(await screen.findByRole('heading', { name: 'Logistics dashboard' }, LAZY)).toBeVisible()
    await waitFor(() => expect(screen.getByTestId('record-count')).toHaveTextContent(/of 10,000/), {
      timeout: 5_000,
    })
    // Without WebGL the panel's text summary names the linked view.
    expect(screen.getByText(/^3D map of [\d,]+ of 10,000 deliveries \(filtered\)/)).toBeVisible()
    expect(document.title).toBe('Dashboard · VizSpace')
  })
})
