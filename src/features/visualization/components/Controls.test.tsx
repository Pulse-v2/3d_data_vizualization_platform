import { fireEvent, render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { TooltipProvider } from '@/components/ui/tooltip'
import { useCameraStore } from '@/store/cameraStore'
import { useFilterStore } from '@/store/filterStore'
import { useSelectionStore } from '@/store/selectionStore'
import { OPACITY_RANGE, useVisualizationStore } from '@/store/visualizationStore'
import { makeDelivery, setDataset } from '@/test/helpers'
import { useClusterHoverStore } from '../lib/clusterHoverStore'
import { CameraToolbar } from './CameraToolbar'
import { ClusterTooltip } from './ClusterTooltip'
import { PointAppearanceControls } from './PointAppearanceControls'

describe('CameraToolbar', () => {
  const renderToolbar = () =>
    render(
      <TooltipProvider>
        <CameraToolbar />
      </TooltipProvider>,
    )

  it('resets the view', async () => {
    const user = userEvent.setup()
    renderToolbar()
    await user.click(screen.getByRole('button', { name: 'Reset view' }))
    expect(useCameraStore.getState().command).toMatchObject({ type: 'reset' })
  })

  it('focuses the selection only when one is selected and visible', async () => {
    const user = userEvent.setup()
    setDataset([makeDelivery({ id: 'DLV-1', status: 'pending' })])
    renderToolbar()
    const focus = screen.getByRole('button', { name: 'Focus selected' })
    expect(focus).toBeDisabled()

    useSelectionStore.getState().select('DLV-1')
    await user.click(await screen.findByRole('button', { name: 'Focus selected' }))
    expect(useCameraStore.getState().command).toMatchObject({ type: 'focus', id: 'DLV-1' })

    useFilterStore.getState().setStatus('completed')
    expect(await screen.findByRole('button', { name: 'Focus selected' })).toBeDisabled()
  })
})

describe('PointAppearanceControls', () => {
  it('changes point size and opacity from the keyboard', () => {
    render(<PointAppearanceControls />)
    const size = screen.getByRole('slider', { name: 'Point size' })
    const opacity = screen.getByRole('slider', { name: 'Opacity' })
    const before = useVisualizationStore.getState().pointSize

    fireEvent.keyDown(size, { key: 'ArrowRight' })
    expect(useVisualizationStore.getState().pointSize).toBeCloseTo(before + 0.01)

    fireEvent.keyDown(opacity, { key: 'Home' })
    expect(useVisualizationStore.getState().opacity).toBe(OPACITY_RANGE[0])
  })
})

describe('ClusterTooltip', () => {
  it('is hidden until a cluster is hovered, then summarises it', () => {
    const { rerender } = render(<ClusterTooltip ref={null} />)
    expect(screen.getByTestId('cluster-tooltip')).not.toBeVisible()

    useClusterHoverStore.getState().setHovered({
      position: [0, 0, 0],
      members: 1_234,
      dominantLabel: 'Completed',
      dominantShare: 0.875,
    })
    rerender(<ClusterTooltip ref={null} />)
    const tooltip = screen.getByTestId('cluster-tooltip')
    expect(tooltip).toHaveTextContent('1,234 deliveries')
    expect(tooltip).toHaveTextContent('Mostly Completed (87.5%)')
    expect(tooltip).toHaveTextContent('Click to zoom in')
  })

  it('uses the singular for a single delivery', () => {
    useClusterHoverStore.getState().setHovered({
      position: [0, 0, 0],
      members: 1,
      dominantLabel: 'Van',
      dominantShare: 1,
    })
    render(<ClusterTooltip ref={null} />)
    expect(screen.getByTestId('cluster-tooltip')).toHaveTextContent('1 delivery')
  })
})
