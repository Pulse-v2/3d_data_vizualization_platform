import { render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { generateDeliveries } from '@/data/generateDeliveries'
import { useDatasetStore } from '@/store/datasetStore'
import { useFilterStore } from '@/store/filterStore'
import { formatEuro } from '@/utils/format'
import { FiltersPanel } from './FiltersPanel'

const records = generateDeliveries(500, 11)
const initial = { dataset: useDatasetStore.getState(), filters: useFilterStore.getState() }

beforeEach(() => {
  useDatasetStore.setState({
    status: 'success',
    dataset: { id: 'logistics', records, options: { size: 1_000, seed: 11 }, loadTimeMs: 1 },
  })
})
afterEach(() => {
  useDatasetStore.setState(initial.dataset, true)
  useFilterStore.setState(initial.filters, true)
})

const matchCount = () =>
  Number(screen.getByTestId('filter-match-count').textContent!.replace(/,/g, ''))

describe('FiltersPanel', () => {
  it('starts with every record matching and reset disabled', () => {
    render(<FiltersPanel />)
    expect(matchCount()).toBe(records.length)
    expect(screen.getByRole('button', { name: /reset filters/i })).toBeDisabled()
  })

  it('filters by status and vehicle and updates the match count', async () => {
    const user = userEvent.setup()
    render(<FiltersPanel />)

    const status = screen.getByRole('radiogroup', { name: 'Status' })
    await user.click(within(status).getByRole('radio', { name: 'pending' }))
    expect(useFilterStore.getState().status).toBe('pending')

    const vehicle = screen.getByRole('radiogroup', { name: 'Vehicle' })
    const truck = within(vehicle).getByRole('radio', { name: 'truck' })
    await user.click(truck)
    expect(truck).toHaveAttribute('aria-checked', 'true')
    expect(matchCount()).toBe(
      records.filter((r) => r.status === 'pending' && r.vehicleType === 'truck').length,
    )

    // Clicking the active option again keeps it; "All" clears it.
    await user.click(truck)
    expect(useFilterStore.getState().vehicle).toBe('truck')
    await user.click(within(vehicle).getByRole('radio', { name: 'All' }))
    expect(useFilterStore.getState().vehicle).toBeNull()
  })

  it('selects countries with checkboxes and clears them', async () => {
    const user = userEvent.setup()
    render(<FiltersPanel />)

    await user.click(screen.getByRole('checkbox', { name: 'France' }))
    await user.click(screen.getByRole('checkbox', { name: 'Poland' }))
    expect(useFilterStore.getState().countries).toEqual(['France', 'Poland'])
    expect(matchCount()).toBe(
      records.filter((r) => r.country === 'France' || r.country === 'Poland').length,
    )

    await user.click(screen.getByRole('button', { name: 'Clear countries (2)' }))
    expect(useFilterStore.getState().countries).toEqual([])
  })

  it('narrows a range with the keyboard and resets everything', async () => {
    const user = userEvent.setup()
    render(<FiltersPanel />)

    const maxPrice = screen.getByRole('slider', { name: 'Price maximum' })
    maxPrice.focus()
    await user.keyboard('{PageDown}{PageDown}{PageDown}')
    const { max } = useFilterStore.getState().ranges.price
    expect(max).not.toBeNull()
    expect(maxPrice).toHaveAttribute('aria-valuetext', formatEuro(max!))
    expect(matchCount()).toBe(records.filter((r) => r.price <= max!).length)

    await user.click(screen.getByRole('button', { name: /reset filters \(1\)/i }))
    expect(useFilterStore.getState().ranges.price).toEqual({ min: null, max: null })
    expect(matchCount()).toBe(records.length)
  })
})
