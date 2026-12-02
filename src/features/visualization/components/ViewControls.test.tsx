import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { useVisualizationStore } from '@/store/visualizationStore'
import { LodIndicator } from './LodIndicator'
import { ViewControls } from './ViewControls'

const initial = useVisualizationStore.getState()
afterEach(() => useVisualizationStore.setState(initial, true))

describe('ViewControls', () => {
  it('switches the visualization mode and clustering', async () => {
    const user = userEvent.setup()
    render(<ViewControls />)

    const view = screen.getByRole('radiogroup', { name: 'View' })
    expect(screen.getByRole('radio', { name: 'Scatter' })).toBeChecked()
    await user.click(screen.getByRole('radio', { name: 'Map' }))
    expect(useVisualizationStore.getState().mode).toBe('geographic')
    // Clicking the active option again keeps it.
    await user.click(screen.getByRole('radio', { name: 'Map' }))
    expect(useVisualizationStore.getState().mode).toBe('geographic')
    expect(view).toBeInTheDocument()

    await user.click(screen.getByRole('radio', { name: 'On' }))
    expect(useVisualizationStore.getState().clustering).toBe('on')
  })

  it('shows the current colour mode', () => {
    useVisualizationStore.getState().setColorMode('deliveryTime')
    render(<ViewControls />)
    expect(screen.getByRole('combobox', { name: 'Colour by' })).toHaveTextContent('Delivery time')
  })
})

describe('LodIndicator', () => {
  it('names the level of detail', () => {
    const { rerender } = render(<LodIndicator />)
    expect(screen.getByTestId('lod-indicator')).toHaveTextContent('Points')

    useVisualizationStore.getState().reportLod('clusters-8')
    useVisualizationStore.getState().reportClusterCount(1_234)
    rerender(<LodIndicator />)
    expect(screen.getByTestId('lod-indicator')).toHaveTextContent('Clusters · 1,234 groups')
  })
})
