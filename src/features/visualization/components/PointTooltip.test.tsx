import { render, screen } from '@testing-library/react'
import { generateDeliveries } from '@/data/generateDeliveries'
import { useSelectionStore } from '@/store/selectionStore'
import { formatDuration, formatEuro, formatKm } from '@/utils/format'
import { PointTooltip } from './PointTooltip'

const records = generateDeliveries(20, 5)
const initial = useSelectionStore.getState()
afterEach(() => useSelectionStore.setState(initial, true))

describe('PointTooltip', () => {
  it('is hidden when nothing is hovered', () => {
    render(<PointTooltip records={records} ref={null} />)
    expect(screen.getByTestId('point-tooltip')).not.toBeVisible()
  })

  it('shows id, route and key metrics of the hovered delivery', () => {
    const d = records[3]!
    useSelectionStore.setState({ hoveredId: d.id })
    render(<PointTooltip records={records} ref={null} />)
    const tooltip = screen.getByTestId('point-tooltip')
    expect(tooltip).toHaveTextContent(d.id)
    expect(tooltip).toHaveTextContent(`${d.originCity} → ${d.city}`)
    expect(tooltip).toHaveTextContent(formatKm(d.distance))
    expect(tooltip).toHaveTextContent(formatDuration(d.deliveryTime))
    expect(tooltip).toHaveTextContent(formatEuro(d.price))
    expect(tooltip).toHaveTextContent(new RegExp(d.status, 'i'))
  })
})
