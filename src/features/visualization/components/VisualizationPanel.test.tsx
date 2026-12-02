import { render as rtlRender, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import type { ReactElement } from 'react'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useDatasetStore } from '@/store/datasetStore'
import { useFilterStore } from '@/store/filterStore'
import { useVisualizationStore } from '@/store/visualizationStore'
import { makeDelivery, setDataset } from '@/test/helpers'
import { isWebGLAvailable } from '../lib/webgl'
import { VisualizationPanel } from './VisualizationPanel'

// jsdom has no WebGL: the canvas itself is covered by Playwright. Here it is a stub, so the
// panel's own states (loading, error, empty, summaries) can be tested.
vi.mock('../lib/webgl', () => ({ isWebGLAvailable: vi.fn(() => true) }))
const canvas = vi.hoisted(() => ({ crash: false }))
vi.mock('./VisualizationCanvas', () => ({
  default: () => {
    if (canvas.crash) throw new Error('Shader failed to compile')
    return <div data-testid="canvas-stub" />
  },
}))

const records = [
  makeDelivery({ id: 'DLV-1', status: 'completed' }),
  makeDelivery({ id: 'DLV-2', status: 'pending' }),
]

// The app provides tooltips at the root.
const render = (ui: ReactElement) =>
  rtlRender(ui, { wrapper: ({ children }) => <TooltipProvider>{children}</TooltipProvider> })

const summary = () => screen.getByRole('img', { name: /^3D / }).getAttribute('aria-label')

describe('VisualizationPanel', () => {
  it('shows a spinner while the first dataset loads', () => {
    useDatasetStore.setState({ status: 'loading', dataset: null })
    render(<VisualizationPanel />)
    expect(screen.getByText('Generating 10,000 deliveries…')).toBeInTheDocument()
  })

  it('shows the error and retries', async () => {
    const user = userEvent.setup()
    const load = vi.fn(async () => {})
    useDatasetStore.setState({ status: 'error', error: 'Network down', dataset: null, load })
    render(<VisualizationPanel />)
    expect(screen.getByText('Unable to load dataset.')).toBeInTheDocument()
    expect(screen.getByText('Network down')).toBeInTheDocument()
    await user.click(screen.getByRole('button', { name: 'Retry' }))
    expect(load).toHaveBeenCalledOnce()
  })

  it('describes the view for screen readers and follows mode and colour', async () => {
    setDataset(records)
    const { rerender } = render(<VisualizationPanel />)
    expect(await screen.findByTestId('canvas-stub')).toBeInTheDocument()
    expect(summary()).toBe(
      '3D scatter plot of 2 deliveries: Distance (km, log) on X, Delivery time (min, log) on Y, Price (€, log) on Z, coloured by status.',
    )

    useVisualizationStore.getState().setMode('geographic')
    useVisualizationStore.getState().setColorMode('vehicleType')
    rerender(<VisualizationPanel />)
    expect(summary()).toMatch(/^3D map of 2 deliveries: Longitude/)
    expect(summary()).toMatch(/coloured by vehicle\.$/)
    expect(screen.getByLabelText('Axes')).toHaveTextContent('Latitude (°)')
  })

  it('mentions filtering and offers to clear filters when nothing matches', async () => {
    const user = userEvent.setup()
    setDataset(records)
    useFilterStore.getState().setStatus('cancelled')
    render(<VisualizationPanel />)
    expect(summary()).toMatch(/^3D scatter plot of 0 of 2 deliveries \(filtered\)/)
    expect(screen.getByText('No deliveries match the selected filters.')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Clear filters' }))
    expect(useFilterStore.getState().status).toBeNull()
    expect(screen.queryByText('No deliveries match the selected filters.')).toBeNull()
  })

  it('falls back to a text summary without WebGL', () => {
    vi.mocked(isWebGLAvailable).mockReturnValueOnce(false)
    setDataset(records)
    render(<VisualizationPanel />)
    expect(screen.getByText('WebGL is not available in this browser.')).toBeInTheDocument()
    expect(screen.getByText(/^3D scatter plot of 2 deliveries/)).toBeInTheDocument()
    expect(screen.queryByTestId('canvas-stub')).toBeNull()
  })

  it('keeps the rest of the dashboard usable when the 3D view crashes, and restarts it', async () => {
    const user = userEvent.setup()
    vi.spyOn(console, 'error').mockImplementation(() => {})
    canvas.crash = true
    setDataset(records)
    render(<VisualizationPanel />)
    expect(await screen.findByRole('alert')).toHaveTextContent('The 3D view stopped working.')
    expect(screen.getByRole('alert')).toHaveTextContent(/3D scatter plot of 2 deliveries/)

    canvas.crash = false
    await user.click(screen.getByRole('button', { name: 'Restart 3D view' }))
    expect(await screen.findByTestId('canvas-stub')).toBeInTheDocument()
  })

  it('names the size being generated while a new dataset loads', () => {
    setDataset(records)
    useDatasetStore.setState({ status: 'loading', size: 50_000 })
    render(<VisualizationPanel />)
    expect(screen.getByText('Generating 50,000 deliveries…')).toHaveAttribute('role', 'status')
    expect(screen.getByTestId('canvas-stub')).toBeInTheDocument()
  })
})
